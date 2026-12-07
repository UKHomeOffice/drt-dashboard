package uk.gov.homeoffice.drt.json

import spray.json.{ deserializationError, DefaultJsonProtocol, JsString, JsValue, RootJsonFormat }
import uk.gov.homeoffice.drt.time.LocalDate

object LocalDateJsonFormats extends DefaultJsonProtocol {
  implicit object LocalDateJsonFormat extends RootJsonFormat[LocalDate] {
    override def read(json: JsValue): LocalDate = json match {
      case JsString(s) =>
        LocalDate.parse(s).getOrElse(deserializationError("Date must be a valid ISO-8601 date in YYYY-MM-DD format"))
      case _ =>
        deserializationError("Date must be a valid ISO-8601 date in YYYY-MM-DD format")
    }

    override def write(obj: LocalDate): JsValue = JsString(obj.toString)
  }
}
