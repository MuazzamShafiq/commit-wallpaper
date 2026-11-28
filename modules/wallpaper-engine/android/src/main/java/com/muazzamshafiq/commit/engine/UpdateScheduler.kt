package com.muazzamshafiq.commit.engine

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobScheduler
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.TimeZone
import java.util.concurrent.TimeUnit

/** Schedules the midnight alarm and the hourly catch-up job. */
object UpdateScheduler {
  const val ACTION_MIDNIGHT = "com.muazzamshafiq.commit.engine.MIDNIGHT_UPDATE"
  private const val ALARM_REQUEST_CODE = 365
  private const val CATCH_UP_JOB_ID = 365

  fun canScheduleExactAlarms(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

  /** Arms the alarm for the next local midnight and makes sure the catch-up job exists. */
  fun scheduleNext(context: Context): Long {
    val alarmManager = context.getSystemService(AlarmManager::class.java)
    val at = UpdatePolicy.nextMidnightMillis(System.currentTimeMillis(), TimeZone.getDefault())
    val intent = alarmIntent(context)
    try {
      if (canScheduleExactAlarms(context)) {
        alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
      } else {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
      }
    } catch (e: SecurityException) {
      // The exact-alarm permission was revoked between the check and the call.
      alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
    }
    EngineSettings(context).nextUpdateAt = at
    ensureCatchUpJob(context)
    return at
  }

  fun cancel(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(alarmIntent(context))
    context.getSystemService(JobScheduler::class.java).cancel(CATCH_UP_JOB_ID)
    EngineSettings(context).nextUpdateAt = null
  }

  /** Hourly check that fixes a stale wallpaper if the alarm was missed. Persisted across reboots. */
  private fun ensureCatchUpJob(context: Context) {
    val jobScheduler = context.getSystemService(JobScheduler::class.java)
    if (jobScheduler.getPendingJob(CATCH_UP_JOB_ID) != null) return
    val job = JobInfo.Builder(CATCH_UP_JOB_ID, ComponentName(context, CatchUpJobService::class.java))
      .setPeriodic(TimeUnit.HOURS.toMillis(1), TimeUnit.MINUTES.toMillis(15))
      .setPersisted(true)
      .build()
    jobScheduler.schedule(job)
  }

  private fun alarmIntent(context: Context): PendingIntent {
    val intent = Intent(context, MidnightAlarmReceiver::class.java).setAction(ACTION_MIDNIGHT)
    return PendingIntent.getBroadcast(
      context,
      ALARM_REQUEST_CODE,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
