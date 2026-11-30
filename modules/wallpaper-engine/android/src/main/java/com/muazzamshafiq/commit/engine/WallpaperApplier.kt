package com.muazzamshafiq.commit.engine

import android.app.WallpaperManager
import android.content.Context

class WallpaperNotAllowedException : IllegalStateException("This device doesn't allow apps to set the wallpaper")

/** Renders today's wallpaper and applies it. Plain Kotlin: safe to call from a background job. */
object WallpaperApplier {
  fun apply(
    context: Context,
    target: WallpaperTarget,
    design: WallpaperDesign,
    theme: Theme,
    adjust: LayoutAdjust,
    progress: YearProgress = YearProgress.today(),
  ) {
    val manager = WallpaperManager.getInstance(context)
    if (!manager.isWallpaperSupported || !manager.isSetWallpaperAllowed) {
      throw WallpaperNotAllowedException()
    }
    val size = ScreenSize.of(context)
    val bitmap = WallpaperRenderer.render(size.width, size.height, progress, design, DeviceCalendar.firstDayOfWeek(), theme, adjust)
    try {
      // When only the home screen is set, Android keeps the current lock wallpaper as it is.
      manager.setBitmap(bitmap, null, true, target.flags)
    } finally {
      bitmap.recycle()
    }

    val settings = EngineSettings(context)
    settings.target = target
    settings.design = design
    settings.theme = theme
    settings.layout = adjust
    settings.lastAppliedDate = progress.isoDate()
  }
}
