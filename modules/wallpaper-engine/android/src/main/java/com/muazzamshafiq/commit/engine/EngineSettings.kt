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

  /** Background, texture and accent the wallpaper was last set with. */
  var theme: Theme
    get() = Theme.fromIds(
      prefs.getString(KEY_BACKGROUND, null),
      prefs.getString(KEY_TEXTURE, null),
      prefs.getString(KEY_ACCENT, null),
    )
    set(value) = prefs.edit()
      .putString(KEY_BACKGROUND, value.background.id)
      .putString(KEY_TEXTURE, value.texture.id)
      .putString(KEY_ACCENT, value.accent.id)
      .apply()

  /** Size, position and footer the wallpaper was last set with. */
  var layout: LayoutAdjust
    get() = LayoutAdjust(
      prefs.getInt(KEY_LAYOUT_SIZE, LayoutAdjust.DEFAULT_SIZE),
      prefs.getInt(KEY_LAYOUT_OFFSET, LayoutAdjust.DEFAULT_OFFSET),
      prefs.getBoolean(KEY_LAYOUT_FOOTER, LayoutAdjust.DEFAULT_SHOW_FOOTER),
    )
    set(value) = prefs.edit()
      .putInt(KEY_LAYOUT_SIZE, value.sizePercent)
      .putInt(KEY_LAYOUT_OFFSET, value.offsetPercent)
      .putBoolean(KEY_LAYOUT_FOOTER, value.showFooter)
      .apply()

  /** ISO date (yyyy-MM-dd) of the last successful update, or null if never applied. */
  var lastAppliedDate: String?
    get() = prefs.getString(KEY_LAST_APPLIED, null)
    set(value) = prefs.edit().putString(KEY_LAST_APPLIED, value).apply()

  /** Daily updates are on by default; they start once the wallpaper has been set from the app. */
  var autoUpdate: Boolean
    get() = prefs.getBoolean(KEY_AUTO_UPDATE, true)
    set(value) = prefs.edit().putBoolean(KEY_AUTO_UPDATE, value).apply()

  /** When the next midnight alarm is due (epoch millis), or null if none is scheduled. */
  var nextUpdateAt: Long?
    get() = prefs.getLong(KEY_NEXT_UPDATE, -1L).takeIf { it >= 0 }
    set(value) = prefs.edit().putLong(KEY_NEXT_UPDATE, value ?: -1L).apply()

  /** The most recent run of any kind, including quiet ones that aren't logged (e.g. hourly checks). */
  var lastCheck: String?
    get() = prefs.getString(KEY_LAST_CHECK, null)
    set(value) = prefs.edit().putString(KEY_LAST_CHECK, value).apply()

  /** True once the first-run intro has been finished or skipped. */
  var onboardingDone: Boolean
    get() = prefs.getBoolean(KEY_ONBOARDING_DONE, false)
    set(value) = prefs.edit().putBoolean(KEY_ONBOARDING_DONE, value).apply()

  /** Newest first. */
  var updateLog: List<String>
    get() = prefs.getString(KEY_LOG, null)?.split('\n')?.filter { it.isNotEmpty() } ?: emptyList()
    set(value) = prefs.edit().putString(KEY_LOG, value.joinToString("\n")).apply()

  private companion object {
    const val PREFS_NAME = "commit_engine"
    const val KEY_TARGET = "target"
    const val KEY_DESIGN = "design"
    const val KEY_BACKGROUND = "background"
    const val KEY_TEXTURE = "texture"
    const val KEY_ACCENT = "accent"
    const val KEY_LAYOUT_SIZE = "layout_size"
    const val KEY_LAYOUT_OFFSET = "layout_offset"
    const val KEY_LAYOUT_FOOTER = "layout_footer"
    const val KEY_LAST_APPLIED = "last_applied_date"
    const val KEY_AUTO_UPDATE = "auto_update"
    const val KEY_NEXT_UPDATE = "next_update_at"
    const val KEY_LOG = "update_log"
    const val KEY_LAST_CHECK = "last_check"
    const val KEY_ONBOARDING_DONE = "onboarding_done"
  }
}
