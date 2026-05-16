package com.library.service.impl;

import com.library.entity.IssuedBook;
import com.library.entity.Payment;
import com.library.entity.Reservation;
import com.library.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/**
 * EmailNotificationService
 * ─────────────────────────────────────────────────────────────
 * Sends beautifully formatted HTML emails for all key library events.
 *
 * All public methods are @Async → they never block the HTTP thread.
 * If mail is disabled (app.mail.enabled=false) all methods return silently.
 *
 * Triggered events:
 *   1. Book Issued      → sendBookIssuedEmail()
 *   2. Book Returned    → sendBookReturnedEmail()
 *   3. Book Lost        → sendBookLostEmail()
 *   4. Due Reminder     → sendDueDateReminderEmail()
 *   5. Overdue Alert    → sendOverdueAlertEmail()
 *   6. Payment Receipt  → sendPaymentConfirmationEmail()
 *   7. Welcome          → sendWelcomeEmail()
 *   8. Reservation Ready→ sendReservationReadyEmail()
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class EmailNotificationService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:LibraryMS <noreply@library.com>}")
    private String mailFrom;

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    private static final DateTimeFormatter DATE_FMT =
        DateTimeFormatter.ofPattern("EEEE, dd MMMM yyyy");
    private static final DateTimeFormatter SHORT_FMT =
        DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final DateTimeFormatter DT_FMT =
        DateTimeFormatter.ofPattern("dd MMM yyyy 'at' hh:mm a");

    // ══════════════════════════════════════════════════════════
    //  PUBLIC API — all @Async (fire and forget)
    // ══════════════════════════════════════════════════════════

    /**
     * Triggered: immediately after a book is successfully issued.
     * Sends: complete issue details — book info, dates, fine policy, links.
     */
    @Async
    public void sendBookIssuedEmail(IssuedBook issue) {
        if (!mailEnabled) return;
        log.info("Sending Book Issued email to: {}", issue.getUser().getEmail());
        sendHtmlEmail(
            issue.getUser().getEmail(),
            "📚 Book Issued: " + issue.getBook().getTitle() + " | LibraryMS",
            buildIssuedBody(issue)
        );
    }

    /**
     * Triggered: immediately after a book is returned (action=RETURN).
     * Sends: return receipt — days held, fine summary, thank-you message.
     */
    @Async
    public void sendBookReturnedEmail(IssuedBook issue) {
        if (!mailEnabled) return;
        log.info("Sending Book Returned email to: {}", issue.getUser().getEmail());
        sendHtmlEmail(
            issue.getUser().getEmail(),
            "✅ Book Returned: " + issue.getBook().getTitle() + " | LibraryMS",
            buildReturnedBody(issue)
        );
    }

    /**
     * Triggered: when a book is reported as lost (action=LOST).
     * Sends: lost confirmation, fine notice, replacement contact info.
     */
    @Async
    public void sendBookLostEmail(IssuedBook issue) {
        if (!mailEnabled) return;
        log.info("Sending Book Lost email to: {}", issue.getUser().getEmail());
        sendHtmlEmail(
            issue.getUser().getEmail(),
            "⚠️ Book Reported Lost: " + issue.getBook().getTitle() + " | LibraryMS",
            buildLostBody(issue)
        );
    }

    /**
     * Triggered: daily at 9 AM for books due in exactly 1 or 3 days.
     * Sends: gentle reminder with urgency level based on days remaining.
     */
    @Async
    public void sendDueDateReminderEmail(IssuedBook issue, long daysLeft) {
        if (!mailEnabled) return;
        log.info("Sending Due Reminder ({} days) to: {}", daysLeft, issue.getUser().getEmail());
        String urgency = daysLeft == 1 ? "🚨 URGENT — Due Tomorrow" : "⏰ Reminder";
        sendHtmlEmail(
            issue.getUser().getEmail(),
            urgency + ": \"" + issue.getBook().getTitle() + "\" due in " + daysLeft + " day(s) | LibraryMS",
            buildReminderBody(issue, daysLeft)
        );
    }

    /**
     * Triggered: daily at midnight when ISSUED books pass their due date.
     * Sends: overdue alert with current fine amount and pay-online link.
     */
    @Async
    public void sendOverdueAlertEmail(IssuedBook issue) {
        if (!mailEnabled) return;
        log.info("Sending Overdue Alert to: {}", issue.getUser().getEmail());
        sendHtmlEmail(
            issue.getUser().getEmail(),
            "🚨 Overdue Notice: \"" + issue.getBook().getTitle() + "\" — Fine Accruing | LibraryMS",
            buildOverdueBody(issue)
        );
    }

    /**
     * Triggered: after Razorpay payment is verified (verifyAndCapture).
     * Also triggered after admin records cash payment or waives fine.
     * Sends: payment receipt with transaction ID and amount.
     */
    @Async
    public void sendPaymentConfirmationEmail(Payment payment) {
        if (!mailEnabled) return;
        log.info("Sending Payment Receipt to: {}", payment.getUser().getEmail());
        sendHtmlEmail(
            payment.getUser().getEmail(),
            "💳 Payment Confirmed — ₹" + String.format("%.2f", payment.getAmount()) + " | LibraryMS",
            buildPaymentBody(payment)
        );
    }

    /**
     * Triggered: when a new user registers with email/password.
     * Sends: welcome email with feature highlights.
     */
    @Async
    public void sendWelcomeEmail(User user) {
        if (!mailEnabled) return;
        log.info("Sending Welcome email to: {}", user.getEmail());
        sendHtmlEmail(
            user.getEmail(),
            "👋 Welcome to LibraryMS, " + user.getName() + "!",
            buildWelcomeBody(user)
        );
    }

    /**
     * Triggered: when a PENDING reservation becomes NOTIFIED (book returned).
     * Sends: availability alert with 48-hour collect window.
     */
    @Async
    public void sendReservationReadyEmail(Reservation reservation) {
        if (!mailEnabled) return;
        log.info("Sending Reservation Ready email to: {}", reservation.getUser().getEmail());
        sendHtmlEmail(
            reservation.getUser().getEmail(),
            "🔔 Your Reserved Book is Ready: " + reservation.getBook().getTitle() + " | LibraryMS",
            buildReservationReadyBody(reservation)
        );
    }

    // ══════════════════════════════════════════════════════════
    //  CORE SEND
    // ══════════════════════════════════════════════════════════

    private void sendHtmlEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            mailSender.send(msg);
            log.info("✉️  Email sent → {} | Subject: {}", to, subject);
        } catch (MessagingException e) {
            log.warn("⚠️  Email failed → {}: {}", to, e.getMessage());
        }
    }

    // ══════════════════════════════════════════════════════════
    //  HTML WRAPPER & HELPERS
    // ══════════════════════════════════════════════════════════

    /** Full HTML shell — header + body card + footer */
    private String wrap(String badge, String bodyContent) {

        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>LibraryMS Notification</title>

              <style>
                *{
                  margin:0;
                  padding:0;
                  box-sizing:border-box;
                }

                body{
                  font-family:Arial,sans-serif;
                  background:#F3EDE4;
                  color:#1C1510;
                  padding:24px 12px;
                }

                .shell{
                  max-width:620px;
                  width:100%%;
                  margin:0 auto;
                }

                .header{
                  background:linear-gradient(135deg,#2E0808 0%%,#6B1D1D 60%%,#7E2828 100%%);
                  padding:20px 24px;
                  border-radius:14px 14px 0 0;
                  color:#E8D080;
                  text-align:center;
                }

                .brand{
                  font-size:26px;
                  font-weight:700;
                  margin-bottom:6px;
                }

                .sub{
                  font-size:12px;
                  letter-spacing:2px;
                  text-transform:uppercase;
                  opacity:.85;
                }

                .badge{
                  margin-top:14px;
                  display:inline-block;
                  padding:7px 14px;
                  border-radius:50px;
                  background:rgba(255,255,255,.12);
                  border:1px solid rgba(255,255,255,.20);
                  font-size:12px;
                  font-weight:700;
                }

                .card{
                  background:#ffffff;
                  border:1px solid #DDD5C8;
                  border-top:none;
                  padding:30px 26px;
                  border-radius:0 0 14px 14px;
                  box-shadow:0 8px 24px rgba(0,0,0,.08);
                }

                .footer{
                  text-align:center;
                  color:#8B8177;
                  font-size:12px;
                  padding:18px 10px;
                  line-height:1.7;
                }

                .footer strong{
                  color:#A67C00;
                }

                /* ── Book info box ── */
                .bk{
                  display:flex;
                  align-items:flex-start;
                  gap:14px;
                  background:linear-gradient(135deg,#F9EDED,#FAF7F2);
                  border-radius:10px;
                  border-left:4px solid #6B1D1D;
                  padding:16px 18px;
                  margin:16px 0 20px;
                }

                .bk-ico{
                  font-size:2rem;
                  flex-shrink:0;
                  line-height:1;
                }

                .bk-title{
                  font-size:1.05rem;
                  font-weight:700;
                  color:#1C1510;
                  font-style:italic;
                  line-height:1.35;
                }

                .bk-author{
                  font-size:.87rem;
                  color:#5A4E44;
                  margin-top:3px;
                }

                .bk-isbn{
                  font-size:.73rem;
                  color:#9A8E84;
                  font-family:monospace;
                  margin-top:5px;
                  letter-spacing:.04em;
                }

                .bk-cat{
                  display:inline-block;
                  margin-top:6px;
                  padding:2px 8px;
                  background:rgba(107,29,29,.08);
                  color:#6B1D1D;
                  border-radius:50px;
                  font-size:.68rem;
                  font-weight:700;
                  text-transform:uppercase;
                  letter-spacing:.06em;
                }

                /* ── Section title ── */
                .sec{
                  font-size:.72rem;
                  font-weight:700;
                  text-transform:uppercase;
                  letter-spacing:.1em;
                  color:#9A8E84;
                  margin:20px 0 8px;
                  padding-bottom:6px;
                  border-bottom:1px solid #EDE7DC;
                }

                /* ── Info grid ── */
                .grid{
                  border:1px solid #EDE7DC;
                  border-radius:8px;
                  overflow:hidden;
                  margin:0 0 20px;
                }

                .row{
                  display:flex;
                  align-items:center;
                  padding:10px 16px;
                  border-bottom:1px solid #F0EBE4;
                }

                .row:last-child{
                  border-bottom:none;
                }

                .row:nth-child(even){
                  background:#FDFAF6;
                }

                .lbl{
                  font-size:.72rem;
                  font-weight:700;
                  text-transform:uppercase;
                  letter-spacing:.06em;
                  color:#9A8E84;
                  min-width:130px;
                  flex-shrink:0;
                }

                .val{
                  font-size:.88rem;
                  font-weight:600;
                  color:#1C1510;
                  word-break:break-word;
                }

                .val.gold{ color:#A67C00; }
                .val.red{  color:#7A1C1C; }
                .val.grn{  color:#2C5F2E; }
                .val.dim{  color:#9A8E84; font-weight:400; }

                /* ── Status boxes ── */
                .sb{
                  display:flex;
                  align-items:flex-start;
                  gap:11px;
                  padding:14px 16px;
                  border-radius:8px;
                  margin:0 0 16px;
                  font-size:.88rem;
                  line-height:1.6;
                }

                .sb.ok{
                  background:#EDF5EE;
                  border:1px solid rgba(44,95,46,.2);
                  border-left:4px solid #2C5F2E;
                  color:#2A5A2A;
                }

                .sb.warn{
                  background:#FDF3DC;
                  border:1px solid rgba(166,124,0,.2);
                  border-left:4px solid #A67C00;
                  color:#7A5500;
                }

                .sb.err{
                  background:#FBF0F0;
                  border:1px solid rgba(122,28,28,.18);
                  border-left:4px solid #7A1C1C;
                  color:#7A1C1C;
                }

                .sb.info{
                  background:#F0F5FB;
                  border:1px solid rgba(26,74,107,.15);
                  border-left:4px solid #1A4A6B;
                  color:#1A4A6B;
                }

                .sb-ico{
                  font-size:1.1rem;
                  flex-shrink:0;
                  margin-top:2px;
                }

                /* ── Fine banners ── */
                .fine-ok{
                  font-size:1.1rem;
                  font-weight:700;
                  color:#2C5F2E;
                  text-align:center;
                  padding:13px 16px;
                  background:#EDF5EE;
                  border-radius:8px;
                  margin-bottom:14px;
                  border:1px solid rgba(44,95,46,.25);
                }

                .fine-bad{
                  font-size:1.3rem;
                  font-weight:700;
                  color:#7A1C1C;
                  text-align:center;
                  padding:13px 16px;
                  background:#FBF0F0;
                  border-radius:8px;
                  margin-bottom:14px;
                  border:1px solid rgba(122,28,28,.2);
                }

                /* ── CTA button ── */
                .cta-wrap{
                  text-align:center;
                  padding:22px 0 8px;
                }

                .cta{
                  display:inline-block;
                  padding:13px 32px;
                  background:linear-gradient(135deg,#2E0808,#6B1D1D);
                  color:#ffffff;
                  border-radius:8px;
                  text-decoration:none;
                  font-weight:700;
                  font-size:.95rem;
                  letter-spacing:.03em;
                  box-shadow:0 4px 16px rgba(107,29,29,.3);
                }

                /* ── Divider ── */
                .div{
                  height:1px;
                  background:linear-gradient(90deg,transparent,#DDD5C8,transparent);
                  margin:20px 0;
                }

                @media(max-width:600px){
                  body{ padding:12px; }
                  .header{ padding:18px 16px; }
                  .card{ padding:22px 16px; }
                  .brand{ font-size:22px; }
                  .row{ flex-direction:column; gap:3px; }
                  .lbl{ min-width:unset; }
                  .bk{ flex-direction:column; gap:8px; }
                }
              </style>
            </head>

            <body>
              <div class="shell">

                <div class="header">
                  <div class="brand">📚 LibraryMS</div>
                  <div class="sub">Your Digital Library</div>
                  <div class="badge">%s</div>
                </div>

                <div class="card">
                  %s
                </div>

                <div class="footer">
                  <strong>LibraryMS</strong><br>
                  This is an automated notification.<br>
                  Please do not reply to this email.
                </div>

              </div>
            </body>
            </html>
            """.formatted(badge, bodyContent);
    }

    /** Renders a book detail box */
    private String bookBox(IssuedBook ib) {
        String cat = ib.getBook().getCategory() != null ? ib.getBook().getCategory() : "";
        return """
            <div class="bk">
              <div class="bk-ico">📖</div>
              <div>
                <div class="bk-title">%s</div>
                <div class="bk-author">by %s</div>
                <div class="bk-isbn">ISBN: %s</div>
                %s
              </div>
            </div>
            """.formatted(
                ib.getBook().getTitle(),
                ib.getBook().getAuthor(),
                ib.getBook().getIsbn(),
                !cat.isEmpty() ? "<span class=\"bk-cat\">" + cat + "</span>" : ""
        );
    }

    /** Renders a single labelled row in the info grid */
    private String row(String label, String valClass, String value) {
        return """
            <div class="row">
              <span class="lbl">%s</span>
              <span class="val %s">%s</span>
            </div>
            """.formatted(label, valClass, value);
    }

    /** Renders a status box (ok / warn / err / info / note) */
    private String sb(String type, String icon, String html) {
        return """
            <div class="sb %s">
              <div class="sb-ico">%s</div>
              <div>%s</div>
            </div>
            """.formatted(type, icon, html);
    }

    /** CTA button */
    private String cta(String href, String label) {
        return """
            <div class="cta-wrap">
              <a href="%s" class="cta">%s</a>
            </div>
            """.formatted(href, label);
    }

    // ══════════════════════════════════════════════════════════
    //  EMAIL BODIES
    // ══════════════════════════════════════════════════════════

    // ── 1. BOOK ISSUED ─────────────────────────────────────────

    private String buildIssuedBody(IssuedBook ib) {
        long daysLeft  = java.time.temporal.ChronoUnit.DAYS.between(LocalDate.now(), ib.getDueDate());
        String dueNote = daysLeft <= 7
            ? " <span style='color:#A67C00;font-weight:700'>(" + daysLeft + " days away!)</span>" : "";

        String body = """
            <h2 style="color:#1C1510;font-size:1.45rem;margin-bottom:8px">📚 Book Issued Successfully!</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              Your book has been issued from <strong>LibraryMS</strong>.
              Please find your complete issue details below and return the book on or before the due date.
            </p>

            %s

            <p class="sec">Issue Details</p>
            <div class="grid">
              %s%s%s%s%s%s
            </div>

            %s

            %s
            """.formatted(
                ib.getUser().getName(),
                bookBox(ib),
                row("Transaction ID", "gold",   "#LMS-" + String.format("%04d", ib.getId())),
                row("Issued On",      "",        ib.getIssueDate().format(DATE_FMT)),
                row("Due Date",       "red",     ib.getDueDate().format(DATE_FMT) + dueNote),
                row("Borrower",       "",        ib.getUser().getName()),
                row("Email",          "dim",     ib.getUser().getEmail()),
                row("Late Fine",      "red",     "₹1.00 per day after due date"),
                sb("info", "ℹ️",
                    "<strong>Reminders:</strong> You will receive email reminders <strong>3 days</strong> and "
                    + "<strong>1 day</strong> before the due date. Fines can be paid online via LibraryMS."),
                cta(frontendUrl + "/my-issues", "View My Issues →")
        );

        return wrap("Book Issued", body);
    }

    // ── 2. BOOK RETURNED ───────────────────────────────────────

    private String buildReturnedBody(IssuedBook ib) {
        double  fine     = ib.getTotalFine()  != null ? ib.getTotalFine()  : 0;
        boolean paid     = Boolean.TRUE.equals(ib.getFinePaid());
        long    daysHeld = ib.getReturnDate() != null
            ? java.time.temporal.ChronoUnit.DAYS.between(ib.getIssueDate(), ib.getReturnDate()) : 0;
        boolean onTime   = ib.getReturnDate() != null &&
            !ib.getReturnDate().isAfter(ib.getDueDate());

        /* Fine/status block */
        String fineBlock;
        if (fine <= 0 || onTime) {
            fineBlock = """
                <div class="fine-ok">✅ No Fine — Returned On Time!</div>
                """ + sb("ok", "🎉",
                "<strong>Great job!</strong> You returned the book before the due date. "
                + "No fine has been applied to your account.");
        } else if (paid) {
            fineBlock = """
                <div class="fine-ok">💳 Fine Cleared — ₹%s Paid ✅</div>
                """.formatted(String.format("%.2f", fine))
                + sb("ok", "✅",
                "The overdue fine of <strong>₹" + String.format("%.2f", fine)
                + "</strong> has been settled. Your account is in good standing.");
        } else {
            fineBlock = """
                <div class="fine-bad">₹%s Outstanding Fine</div>
                """.formatted(String.format("%.2f", fine))
                + sb("err", "⚠️",
                "<strong>An overdue fine of ₹" + String.format("%.2f", fine) + " applies.</strong><br>"
                + "Please pay this fine via LibraryMS to keep your account in good standing. "
                + "Unpaid fines may restrict future borrowing.<br><br>"
                + "<a href='" + frontendUrl + "/my-issues' style='color:#7A1C1C;font-weight:700'>"
                + "→ Pay Fine Online</a>");
        }

        String body = """
            <h2 style="color:#1C1510;font-size:1.45rem;margin-bottom:8px">✅ Book Returned — Thank You!</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              We have successfully processed your book return. Here is your return summary.
            </p>

            %s

            <p class="sec">Return Summary</p>
            <div class="grid">
              %s%s%s%s%s%s
            </div>

            <p class="sec">Fine Status</p>
            %s

            %s
            """.formatted(
                ib.getUser().getName(),
                bookBox(ib),
                row("Transaction ID",  "gold",  "#LMS-" + String.format("%04d", ib.getId())),
                row("Issued On",       "",      ib.getIssueDate().format(SHORT_FMT)),
                row("Due Date",        onTime ? "grn" : "red", ib.getDueDate().format(SHORT_FMT)),
                row("Returned On",     "grn",   ib.getReturnDate() != null ? ib.getReturnDate().format(DATE_FMT) : "—"),
                row("Days Held",       "",      daysHeld + " day" + (daysHeld != 1 ? "s" : "")),
                row("Return Status",   onTime ? "grn" : "red", onTime ? "✅ On Time" : "⚠️ Overdue"),
                fineBlock,
                cta(frontendUrl + "/my-issues", "View My Borrowing History →")
        );

        return wrap("Book Returned", body);
    }

    // ── 3. BOOK LOST ───────────────────────────────────────────

    private String buildLostBody(IssuedBook ib) {
        double fine = ib.getTotalFine() != null ? ib.getTotalFine() : 0;

        String body = """
            <h2 style="color:#7A1C1C;font-size:1.45rem;margin-bottom:8px">⚠️ Book Reported as Lost</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              We have recorded that the following book has been reported as lost.
              Please contact the library at your earliest convenience regarding next steps.
            </p>

            %s

            <p class="sec">Report Details</p>
            <div class="grid">
              %s%s%s%s
            </div>

            %s

            %s

            %s
            """.formatted(
                ib.getUser().getName(),
                bookBox(ib),
                row("Transaction ID", "gold", "#LMS-" + String.format("%04d", ib.getId())),
                row("Originally Issued", "", ib.getIssueDate().format(SHORT_FMT)),
                row("Due Date",          "red", ib.getDueDate().format(SHORT_FMT)),
                row("Outstanding Fine",  fine > 0 ? "red" : "grn",
                    fine > 0 ? "₹" + String.format("%.2f", fine) : "None"),
                sb("err", "❌",
                    "<strong>The book has been marked as Lost.</strong><br>"
                    + "The copy will not be returned to library stock. "
                    + "Any outstanding fine is still applicable. "
                    + "Please contact the library about possible replacement costs."),
                fine > 0 ? sb("warn", "💳",
                    "You have an outstanding fine of <strong>₹" + String.format("%.2f", fine) + "</strong>. "
                    + "Please <a href='" + frontendUrl + "/my-issues' style='color:#7A5500;font-weight:700'>"
                    + "pay it online</a> to keep your account in good standing.") : "",
                cta(frontendUrl + "/my-issues", "View My Issues →")
        );

        return wrap("Book Lost", body);
    }

    // ── 4. DUE DATE REMINDER ───────────────────────────────────

    private String buildReminderBody(IssuedBook ib, long daysLeft) {
        String urgencyColor = daysLeft == 1 ? "#7A1C1C" : "#A67C00";
        String urgencyType  = daysLeft == 1 ? "err" : "warn";
        String urgencyIcon  = daysLeft == 1 ? "🚨" : "⏰";
        String urgencyMsg   = daysLeft == 1
            ? "This book is <strong>due TOMORROW</strong>! Please return it first thing in the morning."
            : "This book is due in <strong>" + daysLeft + " days</strong>. Plan to return it on time.";

        String body = """
            <h2 style="color:%s;font-size:1.45rem;margin-bottom:8px">%s Due Date Reminder</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              This is a friendly reminder about a book currently issued to you.
            </p>

            %s

            <p class="sec">Issue Details</p>
            <div class="grid">
              %s%s%s
            </div>

            %s

            %s
            """.formatted(
                urgencyColor,
                daysLeft == 1 ? "🚨" : "⏰",
                ib.getUser().getName(),
                bookBox(ib),
                row("Issued On",   "",    ib.getIssueDate().format(SHORT_FMT)),
                row("Due Date",    "red", ib.getDueDate().format(DATE_FMT)),
                row("Days Left",   daysLeft == 1 ? "red" : "gold",
                    daysLeft + " day" + (daysLeft != 1 ? "s" : "") + " remaining"),
                sb(urgencyType, urgencyIcon, urgencyMsg
                    + "<br><br><span style='font-size:.83rem'>"
                    + "A late fine of <strong>₹1.00 per day</strong> will apply after the due date.</span>"),
                cta(frontendUrl + "/my-issues", "View My Issues →")
        );

        return wrap(daysLeft == 1 ? "Due Tomorrow!" : "Due in " + daysLeft + " Days", body);
    }

    // ── 5. OVERDUE ALERT ───────────────────────────────────────

    private String buildOverdueBody(IssuedBook ib) {
        long days = java.time.temporal.ChronoUnit.DAYS.between(ib.getDueDate(), LocalDate.now());
        double currentFine = days * (ib.getFinePerDay() != null ? ib.getFinePerDay() : 1.0);

        String body = """
            <h2 style="color:#7A1C1C;font-size:1.45rem;margin-bottom:8px">🚨 Book Overdue — Immediate Action Required</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              The following book issued to you is now <strong>overdue</strong>.
              Please return it immediately to avoid further charges.
            </p>

            %s

            <p class="sec">Overdue Details</p>
            <div class="grid">
              %s%s%s%s%s
            </div>

            %s%s

            %s
            """.formatted(
                ib.getUser().getName(),
                bookBox(ib),
                row("Transaction ID",   "gold",  "#LMS-" + String.format("%04d", ib.getId())),
                row("Was Due On",       "red",   ib.getDueDate().format(DATE_FMT)),
                row("Days Overdue",     "red",   days + " day" + (days != 1 ? "s" : "")),
                row("Fine Rate",        "",      "₹" + String.format("%.2f", ib.getFinePerDay() != null ? ib.getFinePerDay() : 1.0) + " per day"),
                row("Fine So Far",      "red",   "₹" + String.format("%.2f", currentFine) + " (increases daily)"),
                sb("err", "🚨",
                    "<strong>Your account has an outstanding fine of ₹" + String.format("%.2f", currentFine) + ".</strong><br>"
                    + "Fine amount increases by ₹" + String.format("%.2f", ib.getFinePerDay() != null ? ib.getFinePerDay() : 1.0)
                    + " every day until the book is returned. "
                    + "Please return the book immediately."),
                sb("info", "💳",
                    "You can pay your fine online after returning the book. "
                    + "Visit <a href='" + frontendUrl + "/my-issues' style='color:#1A4A6B;font-weight:700'>"
                    + "My Issues</a> to return the book and pay any applicable fine."),
                cta(frontendUrl + "/my-issues", "Return Book & Pay Fine →")
        );

        return wrap("Overdue Notice", body);
    }

    // ── 6. PAYMENT CONFIRMATION ────────────────────────────────

    private String buildPaymentBody(Payment p) {
        String methodLabel = switch (p.getMethod()) {
            case RAZORPAY -> "Online Payment (Razorpay)";
            case CASH     -> "Cash (Recorded by Admin)";
            case WAIVED   -> "Fine Waived by Admin";
        };
        String paidAt = p.getPaidAt() != null ? p.getPaidAt().format(DT_FMT) : "—";

        String body = """
            <h2 style="color:#2C5F2E;font-size:1.45rem;margin-bottom:8px">💳 Payment Confirmed!</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              Your fine payment has been successfully processed. Here is your receipt.
            </p>

            %s

            <p class="sec">Payment Receipt</p>
            <div class="grid">
              %s%s%s%s%s
            </div>

            %s

            %s
            """.formatted(
                p.getUser().getName(),
                """
                <div class="bk">
                  <div class="bk-ico">💳</div>
                  <div>
                    <div class="bk-title">%s</div>
                    <div class="bk-author">Fine Payment — LibraryMS</div>
                  </div>
                </div>
                """.formatted(p.getIssuedBook().getBook().getTitle()),
                row("Amount Paid",    "grn",   "₹" + String.format("%.2f", p.getAmount())),
                row("Payment Method", "",       methodLabel),
                row("Status",         "grn",   "✅ " + p.getStatus()),
                row("Payment Date",   "",      paidAt),
                p.getRazorpayPaymentId() != null
                    ? row("Payment ID", "dim", p.getRazorpayPaymentId()) : "",
                sb("ok", "🎉",
                    "Your fine has been cleared and your account is in good standing. "
                    + "Thank you for using LibraryMS!"),
                cta(frontendUrl + "/payments/history", "View Payment History →")
        );

        return wrap("Payment Receipt", body);
    }

    // ── 7. WELCOME ─────────────────────────────────────────────

    private String buildWelcomeBody(User user) {
        String body = """
            <h2 style="color:#1C1510;font-size:1.45rem;margin-bottom:8px">👋 Welcome to LibraryMS!</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:20px">
              Dear <strong>%s</strong>,<br>
              Your LibraryMS account has been created successfully.
              Explore our collection, borrow books, and manage everything online.
            </p>

            <p class="sec">What You Can Do</p>
            %s%s%s%s

            <div class="div"></div>

            %s
            """.formatted(
                user.getName(),
                sb("info", "🔍", "<strong>Browse & Search</strong> — Discover books by title, author, ISBN, or category."),
                sb("info", "📖", "<strong>Issue Books</strong> — Borrow up to your allowed limit with flexible due dates."),
                sb("info", "🔔", "<strong>Reminders</strong> — Get automatic email reminders before your due dates."),
                sb("info", "💳", "<strong>Pay Fines Online</strong> — Settle any overdue fines instantly via Razorpay."),
                cta(frontendUrl + "/books", "Browse the Library →")
        );

        return wrap("Welcome", body);
    }

    // ── 8. RESERVATION READY ───────────────────────────────────

    private String buildReservationReadyBody(Reservation res) {
        String expires = res.getExpiresAt() != null
            ? res.getExpiresAt().format(DT_FMT) : "48 hours from now";

        String body = """
            <h2 style="color:#2C5F2E;font-size:1.45rem;margin-bottom:8px">🔔 Your Reserved Book is Available!</h2>
            <p style="color:#5A4E44;font-size:.93rem;line-height:1.7;margin-bottom:4px">
              Dear <strong>%s</strong>,<br>
              Great news! A copy of the book you reserved is now available for borrowing.
            </p>

            <div class="bk">
              <div class="bk-ico">📖</div>
              <div>
                <div class="bk-title">%s</div>
                <div class="bk-author">by %s</div>
                <div class="bk-isbn">ISBN: %s</div>
              </div>
            </div>

            %s

            %s

            %s
            """.formatted(
                res.getUser().getName(),
                res.getBook().getTitle(),
                res.getBook().getAuthor(),
                res.getBook().getIsbn(),
                sb("warn", "⏰",
                    "<strong>Collect by: " + expires + "</strong><br>"
                    + "You have <strong>48 hours</strong> to issue this book. "
                    + "If not collected in time, your reservation will expire and the next person in queue will be notified."),
                sb("ok", "✅",
                    "Click the button below to go to the book page and issue it now."),
                cta(frontendUrl + "/books/" + res.getBook().getId(), "Issue This Book Now →")
        );

        return wrap("Book Available", body);
    }
}
