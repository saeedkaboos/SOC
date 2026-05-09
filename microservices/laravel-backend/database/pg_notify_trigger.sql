-- PostgreSQL Trigger to Notify Laravel on New Alerts
-- You should run this in Supabase SQL Editor

-- 1. Create the notification function
CREATE OR REPLACE FUNCTION notify_new_alert()
RETURNS trigger AS $$
BEGIN
  -- Broadcast a payload containing the newly inserted row to the 'new_alert' channel
  PERFORM pg_notify(
    'new_alert',
    row_to_json(NEW)::text
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create the trigger on the incidents table
DROP TRIGGER IF EXISTS trigger_new_incident_alert ON incidents;
CREATE TRIGGER trigger_new_incident_alert
  AFTER INSERT ON incidents
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_alert();
