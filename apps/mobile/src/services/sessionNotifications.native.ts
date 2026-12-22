import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as N from 'expo-notifications';
import { useAstewristStore as store } from '../store/useAstewristStore';
import { notificationPlan } from './notificationPlan';

const prefix = 'astewrist-session-';
const quiet = prefix + 'silent',
  sound = prefix + 'sound';
async function channels() {
  if (Platform.OS !== 'android') return;
  for (const id of [quiet, sound])
    await N.setNotificationChannelAsync(id, {
      name: id === quiet ? 'Silent checkpoints' : 'Session reminders',
      importance: N.AndroidImportance.HIGH,
      sound: id === quiet ? null : 'default',
      enableVibrate: true,
      vibrationPattern: [0, 300, 100, 300],
    });
}
// A future authenticated push registrar can bind this token to the signed-in device.
export async function buildCrashPushRegistration(projectId: string) {
  await channels();
  if (!(await N.getPermissionsAsync()).granted) return null;
  return {
    token: (await N.getExpoPushTokenAsync({ projectId })).data,
    event: 'job.crashed',
    channelId: quiet,
    sound: false,
  };
}
let serial = Promise.resolve();
let revision = 0;
export function useSessionNotifications() {
  useEffect(() => {
    let previous = '';
    function reconcile() {
      const { session, alertOutputMode } = store.getState();
      const key = [
        session.id,
        session.targetEndAtMs,
        session.status === 'alerting' ? 'active' : session.status,
        alertOutputMode,
      ].join('/');
      if (key === previous) return;
      previous = key;
      const ticket = ++revision;
      serial = serial
        .then(async () => {
          if (ticket !== revision) return;
          for (const item of await N.getAllScheduledNotificationsAsync())
            if (item.identifier.startsWith(prefix))
              await N.cancelScheduledNotificationAsync(item.identifier);
          const plan = notificationPlan(
            session,
            Date.now(),
            alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds',
          );
          if (!plan.length || ticket !== revision) return;
          await channels();
          if (
            !(await N.getPermissionsAsync()).granted &&
            !(await N.requestPermissionsAsync()).granted
          ) {
            if (ticket === revision)
              store.setState({ lastToastMessage: 'Notifications disabled. Set a backup alarm.' });
            return;
          }
          if (
            Platform.OS === 'android' &&
            !(await N.getExactAlarmPermissionsAsync()).granted &&
            ticket === revision
          ) {
            store.setState({
              lastToastMessage: 'Timing may vary. Enable Alarms & reminders in Android settings.',
            });
          }
          for (const { at, kind, willPlayAudio } of plan.reverse()) {
            if (ticket !== revision) return;
            if (at <= Date.now()) continue;
            await N.scheduleNotificationAsync({
              identifier: prefix + at,
              content: {
                title: 'Astewrist',
                body:
                  kind === 'wake'
                    ? 'Time to wake up'
                    : kind === 'complete'
                      ? 'Session complete'
                      : 'Session reminder · ' + kind,
                sound: willPlayAudio ? 'default' : false,
              },
              trigger: {
                type: N.SchedulableTriggerInputTypes.DATE,
                date: new Date(at),
                channelId: willPlayAudio ? sound : quiet,
              },
            });
          }
        })
        .catch(() => {
          if (ticket === revision)
            store.setState({
              lastToastMessage:
                'Could not update lock-screen reminders. Check notification settings.',
            });
        });
    }
    reconcile();
    const off = store.subscribe(reconcile);
    return () => {
      off();
      revision++;
    };
  }, []);
}
