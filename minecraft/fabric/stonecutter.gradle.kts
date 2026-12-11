plugins {
    id("dev.kikugie.stonecutter")
}

stonecutter active "26.3"

// See https://stonecutter.kikugie.dev/wiki/config/params
stonecutter parameters {
    // Version-specific renames go here once more versions are added, e.g.:
    // replacements {
    //     string(current.parsed >= "1.21.11") { replace("ResourceLocation", "Identifier") }
    // }
}
