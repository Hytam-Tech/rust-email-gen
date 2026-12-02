mod cleanup_expired_emails;
mod fetch_emails;
mod inspire;
mod promote_admin;
mod simulate_incoming_email;
mod test_imap_connection;

use laravel::schedule::{self, Schedule};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("emails:fetch").every_minute();
    schedule.command("emails:cleanup").every_five_minutes();
}
