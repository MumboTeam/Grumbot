plugins {
    java
    id("com.gradleup.shadow")
    id("xyz.jpenilla.run-velocity")
}

version = property("mod.version") as String
base.archivesName = "${property("mod.id")}-velocity"

repositories {
    mavenCentral()
    maven("https://repo.papermc.io/repository/maven-public/") { name = "PaperMC" }
}

dependencies {
    // Only compileOnly, so Velocity's annotation processor doesn't run: velocity-plugin.json is written by hand
    // in src/main/resources, like Paper's plugin.yml, so the version comes from gradle.properties.
    compileOnly("com.velocitypowered:velocity-api:${property("velocity.api")}")
    // The shaded common jar (Redis client relocated inside it)
    implementation(project(path = ":common", configuration = "shadowRuntimeElements"))
}

java {
    // velocity-api itself targets Java 25
    toolchain.languageVersion = JavaLanguageVersion.of(25)
}

tasks {
    processResources {
        val props = mapOf("version" to project.version.toString())
        inputs.properties(props)
        filesMatching("velocity-plugin.json") { expand(props) }
    }

    jar {
        archiveClassifier = "dev"
    }

    // The shaded jar (with common bundled in) is the one to put on a proxy
    shadowJar {
        archiveClassifier = ""
    }

    build {
        dependsOn(shadowJar)
    }

    // Same task name as in fabric/ and paper/, so `./gradlew buildAndCollect` collects every jar into build/libs/
    register<Copy>("buildAndCollect") {
        group = "build"
        description = "Builds the plugin jar and copies it to the root build/libs/"
        from(shadowJar.flatMap { it.archiveFile })
        into(rootProject.layout.buildDirectory.dir("libs"))
    }

    runVelocity {
        velocityVersion(project.property("velocity.api") as String)
        runDirectory = rootProject.file("run/velocity")
    }
}
