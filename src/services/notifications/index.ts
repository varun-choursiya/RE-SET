export {
  getNotificationCapability,
  requestNotificationPermission,
  showSystemNotification,
  hasReminderFired,
  markReminderFired,
  getFiredCountForDate,
  clearFiredRemindersForDate,
  type BrowserPermissionState,
  type NotificationCapability,
} from '@/services/notifications/notificationService';

export {
  REMINDER_TONE_OPTIONS,
  isAudioSupported,
  isVibrationSupported,
  playAppFeedback,
  playNotificationAlert,
  playReminderTone,
  previewReminderTone,
  triggerVibration,
  type AppFeedbackKind,
  type ReminderToneOption,
} from '@/services/notifications/soundService';

export {
  buildTodayReminderPlan,
  getDueReminders,
  getUpcomingReminders,
  getCurrentMinutesOfDay,
  parseTimeToMinutes,
  minutesToTime24,
  type ReminderCategory,
  type ScheduledReminder,
} from '@/services/notifications/reminderScheduler';
