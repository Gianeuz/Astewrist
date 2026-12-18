import { z } from 'zod';

export const LocaleSchema = z.enum(['en', 'fil']);
export type Locale = z.infer<typeof LocaleSchema>;

export const ThemeModeSchema = z.enum(['light', 'dark']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const SessionModeSchema = z.enum([
  'deep_work',
  'lab_exam',
  'hackathon_overnight',
  'build_ml_watch',
]);
export type SessionMode = z.infer<typeof SessionModeSchema>;

export const GearPresetSchema = z.enum([
  'laptop',
  'charger',
  'usb_ssd',
  'bag',
  'id_keys',
  'custom',
]);
export type GearPreset = z.infer<typeof GearPresetSchema>;

export const GuardModeSchema = z.enum(['leave_behind', 'nap_away']);
export type GuardMode = z.infer<typeof GuardModeSchema>;

export const ProximityStateSchema = z.enum([
  'near',
  'drifting',
  'too_far',
  'disconnected',
]);
export type ProximityState = z.infer<typeof ProximityStateSchema>;

export const BandConnectionStateSchema = z.enum([
  'disconnected',
  'scanning',
  'connecting',
  'connected',
]);
export type BandConnectionState = z.infer<typeof BandConnectionStateSchema>;

export const HapticPatternIdSchema = z.enum([
  'WELLNESS_NUDGE',
  'TIMER_JOB_WAKEUP',
  'JOB_CRASH_ERROR',
  'GEAR_GUARD_ALARM',
  'LOW_BATTERY',
  'CONNECTION_LOST',
]);
export type HapticPatternId = z.infer<typeof HapticPatternIdSchema>;

export const EscalationStageSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type EscalationStage = z.infer<typeof EscalationStageSchema>;

export const AlertAckSourceSchema = z.enum(['wristband_tap', 'phone_ui', 'auto']);
export type AlertAckSource = z.infer<typeof AlertAckSourceSchema>;

export const AlertOutputModeSchema = z.enum([
  'wristband',
  'phone_vibrate',
  'earbuds_tone',
  'phone_and_earbuds',
]);
export type AlertOutputMode = z.infer<typeof AlertOutputModeSchema>;

export const AlertToneStyleSchema = z.enum(['soft_toot', 'crisp_beep', 'low_hum']);
export type AlertToneStyle = z.infer<typeof AlertToneStyleSchema>;

export const AlertStatusSchema = z.enum([
  'active',
  'acknowledged',
  'resolved',
  'escalated_phone',
]);
export type AlertStatus = z.infer<typeof AlertStatusSchema>;

export const JobStatusSchema = z.enum([
  'running',
  'finishing',
  'completed',
  'crashed',
  'heartbeat_lost',
  'cancelled',
]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const CliJobEventTypeSchema = z.enum([
  'job.started',
  'job.heartbeat',
  'job.progress',
  'job.finishing',
  'job.completed',
  'job.crashed',
  'job.cancelled',
]);
export type CliJobEventType = z.infer<typeof CliJobEventTypeSchema>;

export const CliJobEventSchema = z.object({
  jobId: z.string().min(1),
  event: CliJobEventTypeSchema,
  command: z.string().min(1),
  label: z.string().optional(),
  hostName: z.string().default('dev-laptop'),
  progressPct: z.number().min(0).max(100).nullable().optional(),
  etaSeconds: z.number().int().nonnegative().nullable().optional(),
  exitCode: z.number().int().nullable().optional(),
  errorSummary: z.string().nullable().optional(),
  laptopBatteryPct: z.number().min(0).max(100).nullable().optional(),
  timestamp: z.string().datetime().optional(),
});
export type CliJobEvent = z.infer<typeof CliJobEventSchema>;

export const GearTagSchema = z.object({
  id: z.string(),
  preset: GearPresetSchema,
  name: z.string().min(1),
  icon: z.string(),
  guardMode: GuardModeSchema,
  proximityState: ProximityStateSchema,
  rssiDbm: z.number(),
  smoothedRssiDbm: z.number(),
  batteryPct: z.number().min(0).max(100),
  lastSeenLocation: z.string(),
  lastSeenAtMs: z.number(),
  isGuarded: z.boolean(),
  sensitivityOffsetDbm: z.number().min(-10).max(10).default(0),
  gracePeriodSec: z.number().int().min(0).max(60).default(10),
  pendingState: ProximityStateSchema.nullable().default(null),
  pendingCount: z.number().int().nonnegative().default(0),
  outOfRangeSinceMs: z.number().nullable().default(null),
  alarmActive: z.boolean().default(false),
});
export type GearTag = z.infer<typeof GearTagSchema>;

export const BandDeviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  connectionState: BandConnectionStateSchema,
  batteryPct: z.number().min(0).max(100),
  rssiDbm: z.number(),
  lastSyncedAtMs: z.number(),
  disconnectedSinceMs: z.number().nullable(),
  firmwareVersion: z.string().default('1.0.0-sim'),
});
export type BandDevice = z.infer<typeof BandDeviceSchema>;

export const SessionConfigSchema = z.object({
  mode: SessionModeSchema,
  title: z.string().min(1),
  durationMinutes: z.number().int().min(1).max(720),
  focusBlockMin: z.number().int().min(5).max(60).optional(),
  breakMin: z.number().int().min(1).max(20).optional(),
  checkInMin: z.number().int().min(5).max(60).optional(),
  sound: z.enum(['Rain','Café','Brown noise','Pink noise','White noise']).optional(),
  /** Deep Work: 20-20-20 eye break & hydration intervals */
  eyeBreakIntervalMin: z.number().int().min(5).max(60).default(20),
  hydrationIntervalMin: z.number().int().min(15).max(120).default(45),
  /** Lab/Exam & Hackathon: silent-only & escalation lead times */
  silentOnly: z.boolean().default(true),
  leadStage1Min: z.number().min(1).max(30).default(10),
  leadStage2Min: z.number().min(1).max(15).default(5),
  leadStage3Min: z.number().min(0.5).max(5).default(1),
  /** Hackathon: optional hard sleep cutoff timestamp (HH:MM) */
  hardCutoffLabel: z.string().optional(),
  /** Guard mode applied to priority tech gear when session starts */
  autoGuardMode: GuardModeSchema.default('leave_behind'),
  /** Optional command label for Build / ML Watch */
  watchedCommand: z.string().optional(),
});
export type SessionConfig = z.infer<typeof SessionConfigSchema>;

export const TrackedJobSchema = z.object({
  id: z.string(),
  command: z.string(),
  label: z.string(),
  hostName: z.string(),
  status: JobStatusSchema,
  progressPct: z.number().min(0).max(100),
  etaSeconds: z.number().int().nonnegative().nullable(),
  exitCode: z.number().int().nullable(),
  errorSummary: z.string().nullable(),
  laptopBatteryPct: z.number().min(0).max(100).nullable(),
  startedAtMs: z.number(),
  lastHeartbeatAtMs: z.number(),
  endedAtMs: z.number().nullable(),
});
export type TrackedJob = z.infer<typeof TrackedJobSchema>;

export const AlertItemSchema = z.object({
  id: z.string(),
  patternId: HapticPatternIdSchema,
  title: z.string(),
  subtitle: z.string(),
  confirmLabel: z.string(),
  stage: EscalationStageSchema,
  status: AlertStatusSchema,
  priority: z.number().int().min(1).max(6),
  escalating: z.boolean(),
  sourceType: z.enum(['session', 'job', 'gear', 'safety_net']),
  sourceId: z.string().nullable(),
  triggeredAtMs: z.number(),
  stageUpdatedAtMs: z.number(),
  acknowledgedAtMs: z.number().nullable(),
  ackSource: AlertAckSourceSchema.nullable(),
});
export type AlertItem = z.infer<typeof AlertItemSchema>;

export const ActivityLogCategorySchema = z.enum([
  'sessions',
  'jobs',
  'alerts',
  'devices',
]);
export type ActivityLogCategory = z.infer<typeof ActivityLogCategorySchema>;

export const ActivityLogEntrySchema = z.object({
  id: z.string(),
  category: ActivityLogCategorySchema,
  title: z.string(),
  subtitle: z.string(),
  severity: z.enum(['info', 'success', 'warning', 'critical']),
  createdAtMs: z.number(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type ActivityLogEntry = z.infer<typeof ActivityLogEntrySchema>;
