import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { parseISODate } from './helpers';

const REMINDER_CHANNEL_ID = 'vehicle-reminders';

// Check whether the app is running inside Expo Go where Android notification channels are restricted
function isExpoGoClient() {
  return (
    Constants.appOwnership === 'expo' ||
    Constants.executionEnvironment === 'storeClient' ||
    Boolean(Constants.expoGoConfig)
  );
}

// Configure how notifications behave when the app is open in the foreground
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// Request user permission for local notifications and configure the Android channel when supported
export async function requestNotificationPermissions() {
  try {
    if (Platform.OS === 'web') {
      return false;
    }

    if (Platform.OS === 'android' && !isExpoGoClient()) {
      try {
        await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
          name: 'Maintenance Reminders',
          importance: Notifications.AndroidImportance.HIGH,
        });
      } catch {
        // Custom Android notification channels are unavailable in Expo Go
      }
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.warn('Notification permission check failed:', error);
    return false;
  }
}

// Schedule a local notification at 9:00 AM on the reminder due date if it is in the future
export async function scheduleReminderNotification(reminder, vehicleName) {
  try {
    if (Platform.OS === 'web' || reminder.is_completed) {
      return null;
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }

    const parsedDate = parseISODate(reminder.due_date);
    if (!parsedDate) {
      return null;
    }

    // Schedule for 9:00 AM on the due date
    const triggerDate = new Date(
      parsedDate.getFullYear(),
      parsedDate.getMonth(),
      parsedDate.getDate(),
      9,
      0,
      0
    );

    // If 9:00 AM on that date already passed today, notify shortly if the due date is today
    const now = new Date();
    if (triggerDate <= now) {
      const isSameDay =
        parsedDate.getFullYear() === now.getFullYear() &&
        parsedDate.getMonth() === now.getMonth() &&
        parsedDate.getDate() === now.getDate();

      if (!isSameDay) {
        return null;
      }

      triggerDate.setTime(now.getTime() + 60 * 1000);
    }

    const trigger = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    };

    if (Platform.OS === 'android' && !isExpoGoClient()) {
      trigger.channelId = REMINDER_CHANNEL_ID;
    }

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Service Due: ${reminder.title}`,
        body: vehicleName
          ? `Maintenance reminder for ${vehicleName}`
          : 'Check your vehicle maintenance schedule.',
        sound: true,
        data: { reminderId: reminder.id, vehicleId: reminder.vehicle_id },
      },
      trigger,
    });

    return identifier;
  } catch (error) {
    console.warn('Could not schedule reminder notification:', error);
    return null;
  }
}

// Cancel a previously scheduled notification by its identifier
export async function cancelReminderNotification(notificationId) {
  try {
    if (!notificationId || Platform.OS === 'web') {
      return;
    }
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn('Could not cancel reminder notification:', error);
  }
}
