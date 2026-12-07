import sbt.*

object AppDependencies {
  private val pekkoVersion = "1.7.1"
  private val pekkoHttpVersion = "1.4.2"
  private val slickVersion = "3.5.2"
  private val logbackJsonVersion = "0.1.5"
  private val scalaTestVersion = "3.2.20"

  private val ciriumVersion = "v436"
  private val drtLibVersion = "v1501"

  val compileDependencies: Seq[ModuleID] = Seq(
    "org.apache.pekko"           %% "pekko-actor-typed"         % pekkoVersion,
    "org.apache.pekko"           %% "pekko-http"                % pekkoHttpVersion,
    "org.apache.pekko"           %% "pekko-http-caching"        % pekkoHttpVersion,
    "org.apache.pekko"           %% "pekko-stream"              % pekkoVersion,
    "org.apache.pekko"           %% "pekko-pki"                 % pekkoVersion,
    "org.apache.pekko"           %% "pekko-http-spray-json"     % pekkoHttpVersion,
    "joda-time"                   % "joda-time"                 % "2.15.1",
    "com.typesafe.scala-logging" %% "scala-logging"             % "3.9.6",
    "ch.qos.logback"              % "logback-classic"           % "1.6.8" % Runtime,
    "com.lihaoyi"                %% "scalatags"                 % "0.13.1",
    "uk.gov.homeoffice"          %% "drt-cirium"                % ciriumVersion,
    "uk.gov.homeoffice"          %% "drt-lib"                   % drtLibVersion exclude ("org.scala-lang.modules", "scala-xml"),
    "ch.qos.logback.contrib"      % "logback-json-classic"      % logbackJsonVersion,
    "ch.qos.logback.contrib"      % "logback-jackson"           % logbackJsonVersion,
    "com.fasterxml.jackson.core"  % "jackson-databind"          % "2.21.8",
    "uk.gov.service.notify"       % "notifications-java-client" % "6.0.1-RELEASE",
    "com.github.tototoshi"       %% "scala-csv"                 % "2.0.0",
    "org.scalactic"              %% "scalactic"                 % scalaTestVersion,
    "software.amazon.awssdk"      % "s3"                        % "2.57.13",
    "info.folone"                %% "poi-scala"                 % "2.1.1",
    "com.typesafe.slick"         %% "slick"                     % slickVersion,
    "com.typesafe.slick"         %% "slick-hikaricp"            % slickVersion,
    "org.postgresql"              % "postgresql"                % "42.7.14"
  )

  val testDependencies: Seq[ModuleID] = Seq(
    "com.h2database"    % "h2"                        % "2.5.252"        % Test,
    "org.apache.pekko" %% "pekko-http-testkit"        % pekkoHttpVersion % Test,
    "org.apache.pekko" %% "pekko-stream-testkit"      % pekkoVersion     % Test,
    "org.apache.pekko" %% "pekko-actor-testkit-typed" % pekkoVersion     % Test,
    "org.scalatest"    %% "scalatest"                 % scalaTestVersion % Test,
    "org.specs2"       %% "specs2-core"               % "4.23.0"         % Test,
    "org.mockito"       % "mockito-core"              % "5.24.0"         % Test
  )

  val all: Seq[ModuleID] = compileDependencies ++ testDependencies

  // Spark 4.3.0 pulls Netty 4.2.13.Final, which predates the fix for GHSA-5pvg-856g-cp85 (fixed in 4.2.15.Final).
  // Keep the tcnative bindings and native binaries aligned with the version in Netty's BOM.
  val dependencyOverrides: Seq[ModuleID] = Seq(
    "io.netty" % "netty-all"                       % "4.2.20.Final",
    "io.netty" % "netty-tcnative-classes"          % "2.0.86.Final",
    "io.netty" % "netty-tcnative-boringssl-static" % "2.0.86.Final"
  )
}
