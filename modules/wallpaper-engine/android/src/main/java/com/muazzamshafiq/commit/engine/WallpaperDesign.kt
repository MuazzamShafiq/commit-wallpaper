package com.muazzamshafiq.commit.engine

/** Which wallpaper design to draw. [id] is the value shared with JS and stored in settings. */
enum class WallpaperDesign(val id: String) {
  /** The whole year in one grid of dots (reference: CONTEXT.md §2). */
  YEAR("year"),

  /** Twelve mini month calendars (reference: CONTEXT.md §16). */
  MONTHS("months");

  companion object {
    val DEFAULT = YEAR

    /** Ids saved by builds before the rename, mapped to today's designs. */
    private val LEGACY_IDS = mapOf("dots" to YEAR)

    fun fromId(id: String?): WallpaperDesign =
      entries.firstOrNull { it.id == id } ?: LEGACY_IDS[id] ?: DEFAULT
  }
}
