plugins {
    id("com.gradleup.shadow") version "9.6.1" apply false
    id("xyz.jpenilla.run-paper") version "3.1.0" apply false
    id("xyz.jpenilla.run-velocity") version "3.1.0" apply false
}

subprojects {
    group = property("mod.group") as String
}

// Run tasks must target one server, so don't let a bare name from the root fan out to every project
// (e.g. `./gradlew runServer` would start a Paper server plus one for each Fabric version).
val runTasks = setOf("runServer", "runClient")
if (gradle.startParameter.currentDir == rootDir) {
    val bare = gradle.startParameter.taskNames.filter { it in runTasks }
    if (bare.isNotEmpty()) {
        val fabricVersions = project(":fabric").childProjects.keys.sorted()
        throw GradleException(
            "Start a specific server with its full task path instead of '${bare.joinToString()}':\n" +
                fabricVersions.joinToString("") { "  ./gradlew :fabric:$it:runServer\n" } +
                "  ./gradlew :paper:runServer\n" +
                "  ./gradlew :velocity:runVelocity"
        )
    }
}
