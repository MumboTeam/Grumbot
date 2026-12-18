pluginManagement {
    repositories {
        mavenCentral()
        gradlePluginPortal()
        maven("https://maven.fabricmc.net/") { name = "FabricMC" }
        maven("https://maven.kikugie.dev/releases") { name = "KikuGie Releases" }
        maven("https://maven.kikugie.dev/snapshots") { name = "KikuGie Snapshots" }
    }
}

plugins {
    id("dev.kikugie.stonecutter") version "0.9.8"
    // Picks the right Loom variant per Minecraft version (unobfuscated 26.1+ vs. mapped older versions)
    id("dev.kikugie.loom-back-compat") version "0.4.3"
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}

rootProject.name = "grumbot"

include("common", "paper", "velocity", "fabric")

// Stonecutter only manages the Fabric module; common, paper and velocity are ordinary single-version projects.
stonecutter {
    create(":fabric") {
        // Add older/newer versions here later, e.g. versions("1.21.11", "26.2", "26.3")
        versions("26.3", "26.4.1")
        vcsVersion = "26.3"
    }
}
