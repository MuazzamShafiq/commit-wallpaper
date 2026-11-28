package com.muazzamshafiq.commit.engine

/** Which wallpaper design to draw. [id] is the value shared with JS and stored in settings. */
enum class WallpaperDesign(val id: String) {
  /** One grid of dots for the whole year (References/image1.png). */
  DOTS("dots"),

  /** Twelve mini month calendars (References/image2.png). */
  MONTHS("months");

  companion object {
    val DEFAULT = DOTS

    fun fromId(id: String?): WallpaperDesign = entries.firstOrNull { it.id == id } ?: DEFAULT
  }
}
