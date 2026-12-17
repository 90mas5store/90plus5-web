export type CampaignType = 'transactional' | 'marketing';

export type TemplateKey = 'delay_apology' | 'batch_update' | 'promotion' | 'custom';

export type AudienceSource = 'orders' | 'customers' | 'manual' | 'followup';

export type RecipientDeliveryStatus = 'sent' | 'failed' | 'skipped_unsubscribed';

export const RESEND_DAILY_QUOTA_REFERENCE = 100;
export const RESEND_BATCH_CHUNK_SIZE = 100;

export interface CommunicationRecipientInput {
    email: string;
    name: string;
    orderId?: string | null;
}

export interface AudienceOrderRow {
    id: string;
    createdAt: string;
    status: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    totalAmount: number;
    fulfillmentType: string;
    weeksElapsed: number;
    itemsSummary: string;
    itemCount: number;
    isUnsubscribed: boolean;
}

export interface AudienceCustomerRow {
    email: string;
    name: string;
    phone: string;
    totalOrders: number;
    totalJerseys: number;
    totalSpent: number;
    lastOrderDate: string;
    loyaltyTier: 'VIP_LEGEND' | 'LOYAL_FAN' | 'STARTER_FAN';
    isUnsubscribed: boolean;
}

export interface ActiveCouponOption {
    id: string;
    code: string;
    description: string | null;
    discountPct: number;
    expiresAt: string | null;
}

export interface AudiencePayload {
    orders: AudienceOrderRow[];
    customers: AudienceCustomerRow[];
    coupons: ActiveCouponOption[];
    sentTodayCount: number;
    unsubscribedCount: number;
    adminEmail: string;
}

export interface EmailCampaignSummary {
    id: string;
    created_at: string;
    created_by: string;
    campaign_type: CampaignType;
    template_key: TemplateKey;
    audience_source: AudienceSource;
    subject: string;
    heading: string;
    body: string;
    cta_label: string | null;
    cta_url: string | null;
    banner_url: string | null;
    coupon_code: string | null;
    coupon_discount_pct: number | null;
    log_to_order_notes: boolean;
    parent_campaign_id: string | null;
    total_recipients: number;
    sent_count: number;
    failed_count: number;
    skipped_unsubscribed: number;
}

export interface EmailCampaignRecipientRow {
    id: string;
    campaign_id: string;
    email: string;
    customer_name: string | null;
    order_id: string | null;
    status: RecipientDeliveryStatus;
    resend_id: string | null;
    error_message: string | null;
    sent_at: string;
}

export interface UnsubscribeRow {
    email: string;
    reason: string | null;
    source_campaign_id: string | null;
    unsubscribed_at: string;
}

export interface CommunicationComposePayload {
    campaignType: CampaignType;
    templateKey: TemplateKey;
    audienceSource: AudienceSource;
    subject: string;
    heading: string;
    body: string;
    ctaLabel?: string;
    ctaUrl?: string;
    bannerUrl?: string;
    couponCode?: string;
    couponDiscountPct?: number | null;
    logToOrderNotes?: boolean;
    parentCampaignId?: string | null;
}

export const ACTIVE_ORDER_STATUSES = [
    'pending_payment_50',
    'deposit_paid',
    'payment_verified',
    'processing',
    'in_transit',
    'shipped_to_hn',
    'in_customs',
    'ready_for_delivery',
    'pending_second_payment',
    'shipped_to_costumer',
] as const;

export const CAMPAIGN_TYPE_LABELS: Record<CampaignType, string> = {
    transactional: 'Aviso de pedido',
    marketing: 'Promoción / Difusión',
};

export const TEMPLATE_LABELS: Record<TemplateKey, string> = {
    delay_apology: 'Disculpa por retraso',
    batch_update: 'Actualización de lote',
    promotion: 'Promoción / Novedad',
    custom: 'Comunicado libre',
};
