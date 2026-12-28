import { Logger } from '@nestjs/common';
import { Context, Mutation, Resolver } from '@nestjs/graphql';
import { Member } from '../../libs/dto/member/member';
import { enforceGuestLimit } from '../../libs/rate-limit';
import { GuestService } from './guest.service';

@Resolver()
export class GuestResolver {
	private readonly logger = new Logger(GuestResolver.name);

	constructor(private readonly guestService: GuestService) {}

	/** public: makes a new buyer account for this visitor and signs it in */
	@Mutation(() => Member)
	public async loginAsGuest(@Context() context: any): Promise<Member> {
		this.logger.log('Mutation: loginAsGuest');
		enforceGuestLimit(context?.req);
		return await this.guestService.loginAsGuest();
	}
}
