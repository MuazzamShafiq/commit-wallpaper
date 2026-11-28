package com.muazzamshafiq.commit.engine

import android.app.WallpaperManager

/** Where the wallpaper goes. [id] is the value shared with JS and stored in settings. */
enum class WallpaperTarget(val id: String) {
  LOCK("lock"),
  HOME("home"),
  BOTH("both");

  /** Flags for [WallpaperManager.setBitmap]. */
  val flags: Int
    get() = when (this) {
      LOCK -> WallpaperManager.FLAG_LOCK
      HOME -> WallpaperManager.FLAG_SYSTEM
      BOTH -> WallpaperManager.FLAG_LOCK or WallpaperManager.FLAG_SYSTEM
    }

  companion object {
    /** The reference design is a lock-screen wallpaper. */
    val DEFAULT = LOCK

    fun fromId(id: String?): WallpaperTarget = entries.firstOrNull { it.id == id } ?: DEFAULT
  }
}
