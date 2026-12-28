import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import DemoSeedRecordSchema from '../../libs/schemas/DemoSeedRecord.model';
import MemberSchema from '../../libs/schemas/Member.model';
import { AuthModule } from '../auth/auth.module';
import { GuestResolver } from './guest.resolver';
import { GuestService } from './guest.service';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: 'Member', schema: MemberSchema },
			{ name: 'DemoSeedRecord', schema: DemoSeedRecordSchema },
		]),
		AuthModule,
	],
	providers: [GuestResolver, GuestService],
})
export class GuestModule {}
