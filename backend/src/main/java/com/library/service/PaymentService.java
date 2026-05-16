package com.library.service;

import com.library.dto.request.CreatePaymentOrderRequest;
import com.library.dto.request.RecordCashPaymentRequest;
import com.library.dto.request.VerifyPaymentRequest;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.PaymentResponse;
import com.library.dto.response.PaymentStatsResponse;
import com.library.dto.response.RazorpayOrderResponse;

public interface PaymentService {

    /** Step 1: Create a Razorpay order for an overdue fine */
    RazorpayOrderResponse createOrder(Long userId, CreatePaymentOrderRequest request);

    /** Step 2: Verify Razorpay signature and mark payment SUCCESS */
    PaymentResponse verifyAndCapture(VerifyPaymentRequest request);

    /** Admin: Record offline cash payment */
    PaymentResponse recordCashPayment(RecordCashPaymentRequest request);

    /** Admin: Waive fine — creates a WAIVED payment record */
    PaymentResponse waiveFine(Long issuedBookId, String notes);

    /** Get all payments for a user */
    PagedResponse<PaymentResponse> getUserPayments(Long userId, int page, int size);

    /** Admin: Get all payments with optional status filter */
    PagedResponse<PaymentResponse> getAllPayments(String status, int page, int size);

    /** Admin: Payment stats */
    PaymentStatsResponse getPaymentStats();

    /** Get single payment */
    PaymentResponse getPaymentById(Long id);
}
