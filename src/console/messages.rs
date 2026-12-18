use laravel::console::{Console, command};

use crate::models::{Message, MessageStatus};

/// How many messages are printed, newest first.
const SHOWN: u64 = 100;

/// Prints the messages still open, newest first. An open studio has no inbox page, so this is how its
/// owner reads what artists and visitors wrote from the landing page.
#[command("messages")]
async fn messages(console: &mut Console) -> laravel::Result<()> {
    let open = Message::query()
        .filter(Message::status.eq(MessageStatus::Open))
        .order_by(Message::created_at.desc())
        .order_by(Message::id.desc())
        .limit(SHOWN)
        .get()
        .await?;

    if open.is_empty() {
        console.line("No open messages.");
        return Ok(());
    }

    for message in open {
        let kind = format!("{:?}", message.kind).to_lowercase();
        let from = match (message.name.as_deref(), message.email.as_deref()) {
            (Some(name), Some(email)) => format!("{name} <{email}>"),
            (Some(one), None) | (None, Some(one)) => one.to_string(),
            (None, None) => "someone who left no name".to_string(),
        };

        console.line(format!("#{} · {kind} · {} · {from}", message.id, message.created_at));
        console.line(format!("  {}", message.subject));
        for line in message.body.lines() {
            console.line(format!("  {line}"));
        }
        if let Some(steps) = &message.steps {
            console.line("  Steps:");
            for line in steps.lines() {
                console.line(format!("    {line}"));
            }
        }
        if let Some(link) = &message.link {
            console.line(format!("  Work: {link}"));
        }
        console.new_line();
    }

    Ok(())
}
