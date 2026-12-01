package com.muazzamshafiq.commit.engine

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.text.format.DateFormat
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileOutputStream
import java.util.TimeZone
import kotlin.math.roundToInt

/**
 * Texture tiles are generated this small and shown about twice as large, so grain and weave stay
 * visible in a 40 dp tile.
 */
private const val TEXTURE_SAMPLE_PX = 64

class RenderOptions : Record {
  /** Defaults to today when year, month and day aren't all given. */
  @Field val year: Int? = null
  @Field val month: Int? = null
  @Field val day: Int? = null

  /** "year" or "months". Defaults to the saved design. */
  @Field val design: String? = null

  /** Theme ids; each defaults to the saved theme's value. */
  @Field val background: String? = null
  @Field val texture: String? = null
  @Field val accent: String? = null

  /**
   * Size (percent), position (percent of the height, negative = up) and whether to draw the footer;
   * each defaults to the saved value.
   */
  @Field val size: Int? = null
  @Field val offset: Int? = null
  @Field val footer: Boolean? = null

  /**
   * Keeps this render apart from the editor's preview, so several can be shown side by side (e.g.
   * "onboarding-today"). Each slot keeps only its latest render. Letters, digits and dashes only.
   */
  @Field val slot: String? = null

  /** Renders at this fraction of the screen size (0.1–1), for small pictures. Defaults to 1. */
  @Field val scale: Double? = null
}

private val SLOT_PATTERN = Regex("[a-z0-9-]{1,40}")

class SetWallpaperOptions : Record {
  @Field val target: String = WallpaperTarget.DEFAULT.id
  @Field val design: String = WallpaperDesign.DEFAULT.id
  @Field val background: String = Theme.DEFAULT.background.id
  @Field val texture: String = Theme.DEFAULT.texture.id
  @Field val accent: String = Theme.DEFAULT.accent.id
  @Field val size: Int = LayoutAdjust.DEFAULT_SIZE
  @Field val offset: Int = LayoutAdjust.DEFAULT_OFFSET
  @Field val footer: Boolean = LayoutAdjust.DEFAULT_SHOW_FOOTER
}

class SetWallpaperFailedException(cause: Throwable) :
  CodedException("ERR_SET_WALLPAPER", cause.message ?: "Couldn't set the wallpaper", cause)

class WallpaperEngineModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("WallpaperEngine")

    Function("getScreenSize") {
      val size = ScreenSize.of(context)
      mapOf("width" to size.width, "height" to size.height)
    }

    Function("getSettings") {
      val settings = EngineSettings(context)
      mapOf(
        "target" to settings.target.id,
        "design" to settings.design.id,
        "background" to settings.theme.background.id,
        "texture" to settings.theme.texture.id,
        "accent" to settings.theme.accent.id,
        "size" to settings.layout.sizePercent,
        "offset" to settings.layout.offsetPercent,
        "footer" to settings.layout.showFooter,
        "autoUpdate" to settings.autoUpdate,
        "lastAppliedDate" to settings.lastAppliedDate,
        "firstDayOfWeek" to DeviceCalendar.firstDayOfWeek(),
        "onboardingDone" to settings.onboardingDone,
      )
    }

    /** Marks the first-run intro as seen (true) or brings it back (false). */
    Function("setOnboardingDone") { done: Boolean ->
      EngineSettings(context).onboardingDone = done
    }

    /** Who made the phone and which Android it runs, so the intro shows only the tips that apply. */
    Function("getDeviceInfo") {
      mapOf(
        "manufacturer" to Build.MANUFACTURER.lowercase(),
        "brand" to Build.BRAND.lowercase(),
        "model" to Build.MODEL,
        "sdkInt" to Build.VERSION.SDK_INT,
        "is24Hour" to DateFormat.is24HourFormat(context),
      )
    }

    /**
     * Opens a system settings page: "app-info" (this app's App info) or "display". Falls back to the
     * main Settings screen if a phone doesn't have that page, rather than throwing into JS.
     */
    Function("openSystemSettings") { page: String ->
      val intent = when (page) {
        "app-info" -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
        "display" -> Intent(Settings.ACTION_DISPLAY_SETTINGS)
        else -> throw IllegalArgumentException("Unknown settings page: $page")
      }
      try {
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (e: ActivityNotFoundException) {
        context.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }

    /** Names and colors of every theme option, so the app's pickers use the same palette as the renderer. */
    Function("getThemeCatalog") {
      mapOf(
        "backgrounds" to ThemeBackground.entries.map {
          mapOf("id" to it.id, "label" to it.label, "family" to it.family.name.lowercase(), "color" to hex(it.color))
        },
        "textures" to ThemeTexture.entries.map { mapOf("id" to it.id, "label" to it.label) },
        "accents" to ThemeAccent.entries.map {
          mapOf("id" to it.id, "label" to it.label, "onDark" to hex(it.onDark), "onLight" to hex(it.onLight))
        },
        "layout" to mapOf(
          "defaultSize" to LayoutAdjust.DEFAULT_SIZE,
          "minSize" to LayoutAdjust.MIN_SIZE,
          "maxSize" to LayoutAdjust.MAX_SIZE,
          "sizeStep" to LayoutAdjust.SIZE_STEP,
          "defaultOffset" to LayoutAdjust.DEFAULT_OFFSET,
          "minOffset" to LayoutAdjust.MIN_OFFSET,
          "maxOffset" to LayoutAdjust.MAX_OFFSET,
          "offsetStep" to LayoutAdjust.OFFSET_STEP,
          "defaultFooter" to LayoutAdjust.DEFAULT_SHOW_FOOTER,
        ),
      )
    }

    AsyncFunction("setWallpaper") { options: SetWallpaperOptions ->
      val target = WallpaperTarget.fromId(options.target)
      val design = WallpaperDesign.fromId(options.design)
      val theme = Theme.fromIds(options.background, options.texture, options.accent)
      val adjust = LayoutAdjust(options.size, options.offset, options.footer)
      val progress = YearProgress.today()
      try {
        WallpaperApplier.apply(context, target, design, theme, adjust, progress)
      } catch (e: Exception) {
        throw SetWallpaperFailedException(e)
      }
      val settings = EngineSettings(context)
      if (settings.autoUpdate) UpdateScheduler.scheduleNext(context)
      val entry = UpdatePolicy.logEntry(
        System.currentTimeMillis(),
        TimeZone.getDefault(),
        UpdateReason.MANUAL,
        "set from app (${target.id}, ${design.id}, ${theme.background.id}/${theme.texture.id}/${theme.accent.id}, " +
          "size ${adjust.sizePercent}%, offset ${adjust.offsetPercent}%" +
          (if (adjust.showFooter) "" else ", no footer") + ")",
      )
      settings.updateLog = UpdatePolicy.appendLog(settings.updateLog, entry)
      mapOf("target" to target.id, "design" to design.id, "appliedDate" to progress.isoDate())
    }

    /**
     * Small sample tiles of every texture on [backgroundId], for the texture picker. Cached on disk
     * by background, since textures never change.
     */
    AsyncFunction("renderTextureSamples") { backgroundId: String ->
      val background = ThemeBackground.fromId(backgroundId)
      val dir = File(context.cacheDir, "texture-samples").apply { mkdirs() }
      ThemeTexture.entries.associate { texture ->
        val file = File(dir, "${background.id}-${texture.id}.png")
        if (!file.exists()) {
          val size = TEXTURE_SAMPLE_PX
          val pixels = TextureGenerator.pixels(size, size, background.color, texture)
          val bitmap = Bitmap.createBitmap(pixels, size, size, Bitmap.Config.ARGB_8888)
          try {
            FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
          } finally {
            bitmap.recycle()
          }
        }
        texture.id to "file://${file.absolutePath}"
      }
    }

    /**
     * Status bar and navigation bar heights in dp, read from the current window, so the UI can stay
     * clear of them. (Replaces react-native-safe-area-context, whose native build hits the Windows
     * 260-character path limit.)
     */
    Function("getSystemBarInsets") {
      val activity = appContext.currentActivity
      val density = context.resources.displayMetrics.density
      val insets = activity?.window?.decorView?.rootWindowInsets
      val (top, bottom) = when {
        insets == null -> 0 to 0
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.R -> {
          val bars = insets.getInsets(android.view.WindowInsets.Type.systemBars())
          bars.top to bars.bottom
        }
        else -> {
          @Suppress("DEPRECATION")
          insets.systemWindowInsetTop to insets.systemWindowInsetBottom
        }
      }
      mapOf("top" to top / density, "bottom" to bottom / density)
    }

    Function("getAutoUpdateStatus") { autoUpdateStatus() }

    AsyncFunction("setAutoUpdate") { enabled: Boolean ->
      val settings = EngineSettings(context)
      settings.autoUpdate = enabled
      if (enabled && settings.lastAppliedDate != null) {
        UpdateScheduler.scheduleNext(context)
      } else {
        UpdateScheduler.cancel(context)
      }
      autoUpdateStatus()
    }

    /** Android 14+: opens Settings › Alarms & reminders for this app. */
    Function("openExactAlarmSettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }

    /** Called when the app opens: catches up a stale wallpaper and re-arms the alarm after a force stop. */
    AsyncFunction("ensureUpToDate") {
      DailyUpdater.run(context, UpdateReason.APP_OPEN)
    }

    // Dev tools for testing the midnight path without waiting for midnight.
    AsyncFunction("runDailyUpdateNow") {
      DailyUpdater.run(context, UpdateReason.MANUAL, force = true)
    }

    Function("debugMarkStale") {
      val settings = EngineSettings(context)
      if (settings.lastAppliedDate != null) settings.lastAppliedDate = "1970-01-01"
    }

    AsyncFunction("renderPreview") { options: RenderOptions ->
      val progress = progressFor(options)
      val design = options.design?.let(WallpaperDesign::fromId) ?: EngineSettings(context).design
      val theme = themeFor(options)
      val adjust = layoutFor(options)
      val screen = ScreenSize.of(context)
      val scale = (options.scale ?: 1.0).coerceIn(0.1, 1.0)
      val width = (screen.width * scale).roundToInt()
      val height = (screen.height * scale).roundToInt()
      val slot = options.slot
      val dir = if (slot == null) {
        File(context.cacheDir, "preview")
      } else {
        require(SLOT_PATTERN.matches(slot)) { "Invalid slot: $slot" }
        File(context.cacheDir, "samples/$slot")
      }
      dir.mkdirs()
      dir.listFiles()?.forEach { if (it.isFile) it.delete() }
      // A unique name per render, so <Image> doesn't show a cached copy.
      val file = File(dir, "preview-${design.id}-${System.currentTimeMillis()}.png")
      WallpaperRenderer.renderToFile(file, width, height, progress, design, DeviceCalendar.firstDayOfWeek(), theme, adjust)
      mapOf("uri" to "file://${file.absolutePath}", "width" to width, "height" to height)
    }

    // Dev tool: renders every day of a year for visual QA (see scripts/pull-renders.mjs).
    AsyncFunction("renderYear") { year: Int, options: RenderOptions ->
      val design = options.design?.let(WallpaperDesign::fromId) ?: EngineSettings(context).design
      val theme = themeFor(options)
      val adjust = layoutFor(options)
      val firstDayOfWeek = DeviceCalendar.firstDayOfWeek()
      val size = ScreenSize.of(context)
      val dir = File(context.cacheDir, "renders/$year")
      dir.deleteRecursively()
      dir.mkdirs()
      val totalDays = YearProgress(year, 1).totalDays
      for (day in 1..totalDays) {
        val file = File(dir, "day-%03d.png".format(day))
        WallpaperRenderer.renderToFile(file, size.width, size.height, YearProgress(year, day), design, firstDayOfWeek, theme, adjust)
      }
      mapOf("directory" to dir.absolutePath, "count" to totalDays, "width" to size.width, "height" to size.height)
    }
  }

  private fun autoUpdateStatus(): Map<String, Any?> {
    val settings = EngineSettings(context)
    return mapOf(
      "enabled" to settings.autoUpdate,
      "active" to (settings.autoUpdate && settings.lastAppliedDate != null),
      "exactAlarmsAllowed" to UpdateScheduler.canScheduleExactAlarms(context),
      "nextUpdateAt" to settings.nextUpdateAt?.toDouble(),
      "lastAppliedDate" to settings.lastAppliedDate,
      "lastCheck" to settings.lastCheck,
      "log" to settings.updateLog,
    )
  }

  /** The theme in [options], falling back to the saved theme for anything not given. */
  private fun themeFor(options: RenderOptions): Theme {
    val saved = EngineSettings(context).theme
    return Theme(
      options.background?.let(ThemeBackground::fromId) ?: saved.background,
      options.texture?.let(ThemeTexture::fromId) ?: saved.texture,
      options.accent?.let(ThemeAccent::fromId) ?: saved.accent,
    )
  }

  /** The size, position and footer in [options], falling back to the saved layout for anything not given. */
  private fun layoutFor(options: RenderOptions): LayoutAdjust {
    val saved = EngineSettings(context).layout
    return LayoutAdjust(
      options.size ?: saved.sizePercent,
      options.offset ?: saved.offsetPercent,
      options.footer ?: saved.showFooter,
    )
  }

  private fun hex(color: Int): String = "#%06X".format(color and 0xFFFFFF)

  private fun progressFor(options: RenderOptions): YearProgress {
    val year = options.year
    val month = options.month
    val day = options.day
    if (year != null && month != null && day != null) return YearProgress.of(year, month, day)
    return YearProgress.today()
  }
}
