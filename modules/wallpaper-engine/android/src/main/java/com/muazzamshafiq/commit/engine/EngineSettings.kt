package com.muazzamshafiq.commit.engine

import android.content.Context

/** Settings the background job needs without JS, stored in SharedPreferences. */
class EngineSettings(context: Context) {
  private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  var target: WallpaperTarget
    get() = WallpaperTarget.fromId(prefs.getString(KEY_TARGET, null))
    set(value) = prefs.edit().putString(KEY_TARGET, value.id).apply()

  var design: WallpaperDesign
    get() = WallpaperDesign.fromId(prefs.getString(KEY_DESIGN, null))
    set(value) = prefs.edit().putString(KEY_DESIGN, value.id).apply()

  /** ISO date (yyyy-MM-dd) of the last successful update, or null if never applied. */
  var lastAppliedDate: String?
    get() = prefs.getString(KEY_LAST_APPLIED, null)
    set(value) = prefs.edit().putString(KEY_LAST_APPLIED, value).apply()

  private companion object {
    const val PREFS_NAME = "commit_engine"
    const val KEY_TARGET = "target"
    const val KEY_DESIGN = "design"
    const val KEY_LAST_APPLIED = "last_applied_date"
  }
}
