import { AuthService } from '../auth/auth.service';
import { GUEST_EMAIL_PATTERN, GuestService, MAX_GUESTS_PER_DAY } from './guest.service';
import { GuestResolver } from './guest.resolver';
import { DEMO_EMAIL_PATTERN } from '../../libs/demo-guards';
import { MemberStatus, MemberType } from '../../libs/enums/member.enum';
import { GUEST_PER_IP_PER_HOUR } from '../../libs/rate-limit';

describe('try as guest', () => {
	let calls: string[];
	let memberModel: any;
	let manifestModel: any;
	let service: GuestService;
	let recent: number;

	beforeEach(() => {
		calls = [];
		recent = 0;
		memberModel = {
			countDocuments: jest.fn(() => ({ exec: async () => recent })),
			create: jest.fn(async (doc) => (calls.push('member'), { ...doc })),
		};
		manifestModel = { create: jest.fn(async (doc) => (calls.push('manifest'), doc)) };
		const auth = new AuthService({ signAsync: jest.fn().mockResolvedValue('token') } as any, {} as any);
		service = new GuestService(memberModel, manifestModel, auth);
	});

	it('makes a verified buyer on the demo domain and signs it in', async () => {
		const guest = await service.loginAsGuest();
		const doc = memberModel.create.mock.calls[0][0];
		expect(doc).toMatchObject({ memberType: MemberType.USER, memberStatus: MemberStatus.ACTIVE });
		expect(doc.memberEmail).toMatch(GUEST_EMAIL_PATTERN);
		expect(doc.memberEmail).toMatch(DEMO_EMAIL_PATTERN);
		expect(doc.emailVerifiedAt).toBeInstanceOf(Date);
		expect(guest.accessToken).toBe('token');
	});

	it('tracks the account before it exists, so the demo reset can always remove it', async () => {
		await service.loginAsGuest();
		expect(calls).toEqual(['manifest', 'member']);
		expect(manifestModel.create).toHaveBeenCalledWith({ runId: 'guest', recordType: 'Member', recordId: memberModel.create.mock.calls[0][0]._id });
	});

	it('gives every visitor an account of their own', async () => {
		await service.loginAsGuest();
		await service.loginAsGuest();
		const [first, second] = memberModel.create.mock.calls.map(([doc]: any) => doc);
		expect(first.memberEmail).not.toBe(second.memberEmail);
		expect(first.memberNick).not.toBe(second.memberNick);
		expect(String(first._id)).not.toBe(String(second._id));
	});

	it('stops at the daily number for the whole site and creates nothing', async () => {
		recent = MAX_GUESTS_PER_DAY;
		await expect(service.loginAsGuest()).rejects.toMatchObject({ code: 'RATE_LIMITED' });
		expect(calls).toEqual([]);
	});

	it('hides a database error', async () => {
		memberModel.create.mockRejectedValue(new Error('E11000 secret detail'));
		await expect(service.loginAsGuest()).rejects.not.toThrow(/E11000/);
	});

	it('limits guests per address', async () => {
		const resolver = new GuestResolver({ loginAsGuest: jest.fn(async () => ({})) } as any);
		const context = { req: { ip: '198.51.100.77' } };
		for (let i = 0; i < GUEST_PER_IP_PER_HOUR; i++) await resolver.loginAsGuest(context);
		await expect(resolver.loginAsGuest(context)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
	});
});
