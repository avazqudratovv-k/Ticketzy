import { Schema } from 'mongoose';

/**
 * One row per root document (member, venue, event) that the demo seed created, and one per guest account.
 * `reset:demo` removes exactly what these rows point at, plus what hangs off it. The API only adds guest rows and never reads them.
 */
const DemoSeedRecordSchema = new Schema(
	{
		/** which run created it, for the report only */
		runId: { type: String, required: true },
		recordType: { type: String, enum: ['Member', 'Venue', 'Event'], required: true },
		recordId: { type: Schema.Types.ObjectId, required: true },
	},
	{ timestamps: { createdAt: true, updatedAt: false }, collection: 'demo_seed_records' },
);
DemoSeedRecordSchema.index({ recordType: 1, recordId: 1 }, { unique: true });
export default DemoSeedRecordSchema;
