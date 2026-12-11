plugins {
    `java-library`
    id("com.gradleup.shadow")
}

version = property("mod.version") as String

repositories {
    mavenCentral()
    maven("https://libraries.minecraft.net/") { name = "Minecraft" }
    maven("https://repo.opencollab.dev/main/") { name = "OpenCollab" }
}

val gson = "com.google.code.gson:gson:2.10.1"
val brigadier = "com.mojang:brigadier:1.3.10"
val slf4j = "org.slf4j:slf4j-api:2.0.17"

dependencies {
    // Both Fabric (via Minecraft) and Paper ship these at runtime, so they are compile-only here.
    compileOnly(gson)
    compileOnly(brigadier)
    compileOnly(slf4j)
    compileOnly("org.jetbrains:annotations:26.0.2")

    // Optional integrations, looked up at runtime only if the plugin/mod is installed
    compileOnly("org.geysermc.floodgate:api:2.2.5-SNAPSHOT")
    compileOnly("net.luckperms:api:5.5")

    // Shaded and relocated into the common jar (see shadowJar below)
    implementation("redis.clients:jedis:6.0.0") {
        exclude(group = "com.google.code.gson")
        exclude(group = "org.slf4j")
    }
}

java {
    // Kept at 21 so the core still runs on 1.20.5+ if older versions are added later.
    toolchain.languageVersion = JavaLanguageVersion.of(25)
}

tasks {
    withType<JavaCompile>().configureEach {
        options.release = 21
        options.encoding = "UTF-8"
    }

    jar {
        archiveClassifier = "plain"
    }

    // The platform modules consume this jar via the `shadowRuntimeElements` configuration.
    shadowJar {
        archiveClassifier = ""
        val libs = "io.github.mumboteam.grumbot.libs"
        relocate("redis.clients", "$libs.redis")
        relocate("org.apache.commons.pool2", "$libs.pool2")
        relocate("org.json", "$libs.json")
        mergeServiceFiles()
        exclude("META-INF/maven/**", "META-INF/versions/*/module-info.class", "module-info.class")
    }
}
