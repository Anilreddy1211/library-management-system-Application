package com.library.controller;

import com.library.entity.IssuedBook;
import com.library.entity.Payment;
import com.library.entity.enums.IssueStatus;
import com.library.repository.IssuedBookRepository;
import com.library.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * ReportController — generates CSV exports for admin reports.
 *
 * Endpoints:
 *   GET /reports/transactions       → all transaction records
 *   GET /reports/overdue            → currently overdue books
 *   GET /reports/payments           → payment history
 *   GET /reports/books-summary      → book catalog summary
 */
@RestController
@RequestMapping("/reports")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Slf4j
public class ReportController {

    private final IssuedBookRepository issuedBookRepository;
    private final PaymentRepository    paymentRepository;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd-MM-yyyy");
    private static final String TIMESTAMP = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")
        .format(java.time.LocalDateTime.now());

    // ── Transactions CSV ──────────────────────────────────────

    @GetMapping(value = "/transactions", produces = "text/csv")
    public ResponseEntity<byte[]> exportTransactions(
            @RequestParam(defaultValue = "") String status) {
        log.info("Admin exporting transactions CSV, status={}", status);

        List<IssuedBook> data;
        if (!status.isBlank()) {
            data = issuedBookRepository.findByStatus(
                IssueStatus.valueOf(status.toUpperCase()),
                PageRequest.of(0, Integer.MAX_VALUE)).getContent();
        } else {
            data = issuedBookRepository.findAll();
        }

        byte[] csv = buildTransactionsCsv(data);
        return csvResponse(csv, "transactions_" + TIMESTAMP + ".csv");
    }

    // ── Overdue CSV ───────────────────────────────────────────

    @GetMapping(value = "/overdue", produces = "text/csv")
    public ResponseEntity<byte[]> exportOverdue() {
        log.info("Admin exporting overdue books CSV");
        List<IssuedBook> data = issuedBookRepository.findOverdueBooks(LocalDate.now());
        byte[] csv = buildTransactionsCsv(data);
        return csvResponse(csv, "overdue_books_" + TIMESTAMP + ".csv");
    }

    // ── Payments CSV ──────────────────────────────────────────

    @GetMapping(value = "/payments", produces = "text/csv")
    public ResponseEntity<byte[]> exportPayments(
            @RequestParam(defaultValue = "") String status) {
        log.info("Admin exporting payments CSV, status={}", status);
        List<Payment> data = paymentRepository.findAll();
        byte[] csv = buildPaymentsCsv(data);
        return csvResponse(csv, "payments_" + TIMESTAMP + ".csv");
    }

    // ── Helpers ───────────────────────────────────────────────

    private byte[] buildTransactionsCsv(List<IssuedBook> list) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            PrintWriter pw = new PrintWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8));
            CSVPrinter printer = new CSVPrinter(pw, CSVFormat.DEFAULT.withHeader(
                "ID", "User Name", "User Email", "Book Title", "Book ISBN",
                "Issue Date", "Due Date", "Return Date", "Status",
                "Fine (₹)", "Fine Paid", "Remarks"
            ));
            for (IssuedBook ib : list) {
                printer.printRecord(
                    ib.getId(),
                    ib.getUser().getName(),
                    ib.getUser().getEmail(),
                    ib.getBook().getTitle(),
                    ib.getBook().getIsbn(),
                    ib.getIssueDate() != null ? ib.getIssueDate().format(DATE_FMT) : "",
                    ib.getDueDate() != null ? ib.getDueDate().format(DATE_FMT) : "",
                    ib.getReturnDate() != null ? ib.getReturnDate().format(DATE_FMT) : "",
                    ib.getStatus(),
                    ib.getTotalFine() != null ? String.format("%.2f", ib.getTotalFine()) : "0.00",
                    ib.getFinePaid() != null && ib.getFinePaid() ? "Yes" : "No",
                    ib.getRemarks() != null ? ib.getRemarks() : ""
                );
            }
            printer.flush();
            return out.toByteArray();
        } catch (Exception e) {
            log.error("CSV generation error: {}", e.getMessage());
            return new byte[0];
        }
    }

    private byte[] buildPaymentsCsv(List<Payment> list) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            PrintWriter pw = new PrintWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8));
            CSVPrinter printer = new CSVPrinter(pw, CSVFormat.DEFAULT.withHeader(
                "ID", "User Name", "User Email", "Book Title",
                "Amount (₹)", "Method", "Status",
                "Razorpay Order ID", "Razorpay Payment ID",
                "Date", "Notes"
            ));
            DateTimeFormatter dtFmt = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");
            for (Payment p : list) {
                printer.printRecord(
                    p.getId(),
                    p.getUser().getName(),
                    p.getUser().getEmail(),
                    p.getIssuedBook().getBook().getTitle(),
                    String.format("%.2f", p.getAmount()),
                    p.getMethod(),
                    p.getStatus(),
                    p.getRazorpayOrderId() != null ? p.getRazorpayOrderId() : "",
                    p.getRazorpayPaymentId() != null ? p.getRazorpayPaymentId() : "",
                    p.getPaidAt() != null ? p.getPaidAt().format(dtFmt) : p.getCreatedAt().format(dtFmt),
                    p.getNotes() != null ? p.getNotes() : ""
                );
            }
            printer.flush();
            return out.toByteArray();
        } catch (Exception e) {
            log.error("Payments CSV error: {}", e.getMessage());
            return new byte[0];
        }
    }

    private ResponseEntity<byte[]> csvResponse(byte[] csv, String filename) {
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
            .contentLength(csv.length)
            .body(csv);
    }
}
