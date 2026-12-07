package uk.gov.homeoffice.drt.json

import org.scalatest.wordspec.AnyWordSpec
import uk.gov.homeoffice.drt.exports.{ Arrivals, ExportPort }
import uk.gov.homeoffice.drt.models.Export
import uk.gov.homeoffice.drt.routes.ExportRoutes.ExportRequest
import uk.gov.homeoffice.drt.time.{ LocalDate, SDate }
import spray.json.JsString

class ExportJsonFormatsTest extends AnyWordSpec {
  "ExportRequest" should {
    "accept and emit the frontend ISO date format" in {
      val request = ExportRequest(
        Arrivals,
        Seq(ExportPort("lhr", Seq("t2"))),
        LocalDate(2026, 8, 1),
        LocalDate(2026, 8, 2)
      )
      val json = ExportJsonFormats.exportRequestJsonFormat.write(request)

      assert(json.asJsObject.fields("startDate") == JsString("2026-08-01"))
      assert(json.asJsObject.fields("endDate") == JsString("2026-08-02"))
      assert(ExportJsonFormats.exportRequestJsonFormat.read(json) == request)
    }
  }

  "RegionExport" should {
    "serialise and deserialise without loss" in {
      val export = Export(
        "email",
        "stn-t1__lhr-t2_lhr-t3",
        LocalDate(2020, 1, 1),
        LocalDate(2020, 1, 2),
        "status",
        SDate(2020, 1, 1)
      )
      val json = ExportJsonFormats.exportJsonFormat.write(export)
      val deserialised = ExportJsonFormats.exportJsonFormat.read(json)
      assert(deserialised == export)
    }
  }
}
