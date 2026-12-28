import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { Member } from '../../libs/dto/member/member';
import { Message } from '../../libs/enums/common.enum';
import { MemberAuthType, MemberStatus, MemberType } from '../../libs/enums/member.enum';
import { DEMO_EMAIL_DOMAIN } from '../../libs/demo-guards';
import { createRateLimitedError } from '../../libs/rate-limit';
import { AuthService } from '../auth/auth.service';

/** new guest accounts the whole site makes in 24 hours, whatever the number of addresses they come from */
export const MAX_GUESTS_PER_DAY = 200;
export const GUEST_EMAIL_PATTERN = /^guest-[0-9a-f]{16}@ticketzy\.demo$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * "Try as guest": every visitor gets a buyer account of their own, so nobody sees or changes what another guest did.
 * The address is on the demo domain, which has no inbox and gets no mail, and nobody knows the password. The account is
 * tracked like the seeded ones, so `npm run reset:demo` removes it together with its orders.
 */
@Injectable()
export class GuestService {
	private readonly logger = new Logger(GuestService.name);

	constructor(
		@InjectModel('Member') private readonly memberModel: Model<Member>,
		@InjectModel('DemoSeedRecord') private readonly manifestModel: Model<any>,
		private readonly authService: AuthService,
	) {}

	public async loginAsGuest(): Promise<Member> {
		await this.assertDailyRoom();
		const _id = new Types.ObjectId();
		const tag = randomBytes(8).toString('hex');
		const memberPassword = await this.authService.hashPassword(randomBytes(32).toString('hex'));
		try {
			// tracked first: a guest that is not in the manifest would look like a real account to the reset
			await this.manifestModel.create({ runId: 'guest', recordType: 'Member', recordId: _id });
			const guest = await this.memberModel.create({
				_id,
				memberEmail: `guest-${tag}@${DEMO_EMAIL_DOMAIN}`,
				memberPassword,
				memberNick: `Guest ${tag.slice(0, 8)}`,
				memberFullName: 'Guest',
				memberType: MemberType.USER,
				memberStatus: MemberStatus.ACTIVE,
				memberAuthType: MemberAuthType.EMAIL,
				emailVerifiedAt: new Date(),
			} as any);
			const result = guest as unknown as Member;
			result.accessToken = await this.authService.createToken(result);
			return result;
		} catch (err) {
			this.logger.error(`guest login failed: ${err.message}`);
			throw new InternalServerErrorException(Message.SOMETHING_WENT_WRONG);
		}
	}

	private async assertDailyRoom(): Promise<void> {
		const recent = await this.memberModel
			.countDocuments({ memberEmail: GUEST_EMAIL_PATTERN, createdAt: { $gte: new Date(Date.now() - DAY_MS) } })
			.exec();
		if (recent >= MAX_GUESTS_PER_DAY) throw createRateLimitedError(60 * 60);
	}
}
