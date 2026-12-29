plugins {
    // Applies the correct Loom variant for the Minecraft version being built
    id("dev.kikugie.loom-back-compat")
}

version = "${property("mod.version")}+${sc.current.version}"
base.archivesName = "${property("mod.id")}-fabric"

val requiredJava: JavaVersion = when {
    sc.current.parsed >= "26.1" -> JavaVersion.VERSION_25
    sc.current.parsed >= "1.20.5" -> JavaVersion.VERSION_21
    else -> JavaVersion.VERSION_17
}

dependencies {
    // Only pulls the Fabric API modules we use instead of the whole thing
    fun fapi(vararg modules: String) {
        for (it in modules) modImplementation(fabricApi.module(it, sc.properties["deps.fabric_api"]))
    }

    minecraft("com.mojang:minecraft:${sc.current.version}")
    // Applies Mojang mappings on obfuscated (pre-26.1) versions; no-op on 26.1+
    loomx.applyMojangMappings()

    // Use mod* configurations even on 26.1+; loom-back-compat converts them
    modImplementation("net.fabricmc:fabric-loader:${sc.properties.get<String>("deps.fabric_loader")}")
    // fabric-permission-api-v1: permission checks that work with LuckPerms and other permission mods
    fapi("fabric-api-base", "fabric-lifecycle-events-v1", "fabric-networking-api-v1", "fabric-message-api-v1", "fabric-command-api-v2", "fabric-permission-api-v1")

    // Optional: only used if Placeholder API is installed
    modCompileOnly("eu.pb4:placeholder-api:${sc.properties.get<String>("deps.placeholder_api")}")

    // The shaded common jar (Redis client relocated inside it), nested in our jar
    val common = project(path = ":common", configuration = "shadowRuntimeElements")
    implementation(common)
    include(common)
}

repositories {
    mavenCentral()
    maven("https://maven.nucleoid.xyz/") { name = "Nucleoid" }
}

loom {
    runConfigs.all {
        preferGradleTask = true
        runDirectory = rootProject.file("run/fabric")
    }
}

java {
    targetCompatibility = requiredJava
    sourceCompatibility = requiredJava
    toolchain.languageVersion = JavaLanguageVersion.of(requiredJava.majorVersion)
}

tasks {
    processResources {
        val props = mapOf(
            "id" to project.property("mod.id"),
            "name" to project.property("mod.name"),
            "version" to project.version.toString(),
            "minecraft" to sc.properties.get<String>("mod.mc_compat"),
            "loader" to Regex("\\d+\\.\\d+").find(sc.properties.get<String>("deps.fabric_loader"))!!.value,
        )
        inputs.properties(props)
        filesMatching("fabric.mod.json") { expand(props) }

        val mixinJava = "JAVA_${requiredJava.majorVersion}"
        inputs.property("mixinJava", mixinJava)
        filesMatching("*.mixins.json") { expand("java" to mixinJava) }
    }

    register<Copy>("buildAndCollect") {
        group = "build"
        description = "Builds the mod jar and copies it to the root build/libs/"
        from(loomx.modJar.flatMap { it.archiveFile })
        into(rootProject.layout.buildDirectory.dir("libs"))
    }
}
