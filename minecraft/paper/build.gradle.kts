plugins {
    java
    id("com.gradleup.shadow")
    id("xyz.jpenilla.run-paper")
}

version = property("mod.version") as String
base.archivesName = "${property("mod.id")}-paper"

repositories {
    mavenCentral()
    maven("https://repo.papermc.io/repository/maven-public/") { name = "PaperMC" }
    maven("https://repo.extendedclip.com/releases/") { name = "PlaceholderAPI" }
}

dependencies {
    compileOnly("io.papermc.paper:paper-api:${property("paper.api")}")
    // Optional: only used if PlaceholderAPI is installed
    compileOnly("me.clip:placeholderapi:2.11.6") { isTransitive = false }
    // The shaded common jar (Redis client relocated inside it)
    implementation(project(path = ":common", configuration = "shadowRuntimeElements"))
}

java {
    toolchain.languageVersion = JavaLanguageVersion.of(25)
}

tasks {
    processResources {
        val props = mapOf(
            "version" to project.version.toString(),
            "apiVersion" to project.property("paper.mc"),
        )
        inputs.properties(props)
        filesMatching("plugin.yml") { expand(props) }
    }

    jar {
        archiveClassifier = "dev"
    }

    // The shaded jar (with common bundled in) is the one to put on a server
    shadowJar {
        archiveClassifier = ""
    }

    build {
        dependsOn(shadowJar)
    }

    // Same task name as in fabric/, so `./gradlew buildAndCollect` collects every jar into build/libs/
    register<Copy>("buildAndCollect") {
        group = "build"
        description = "Builds the plugin jar and copies it to the root build/libs/"
        from(shadowJar.flatMap { it.archiveFile })
        into(rootProject.layout.buildDirectory.dir("libs"))
    }

    runServer {
        minecraftVersion(project.property("paper.mc") as String)
        runDirectory = rootProject.file("run/paper")
    }
}
