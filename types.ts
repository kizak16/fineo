// types.ts: Defines UI-specific and compositional types for the application.
// For raw database table types, see `database.types.ts`.

import type { Database } from './database.types';
import type { User as SupabaseUser } from '@supabase/supabase-js';

// Re-exporting Supabase user type for convenience
export type User = SupabaseUser;

// Re-exporting raw Supabase types for convenience
export type Product = Database['public']['Tables']['products']['Row'];
export type Person = Database['public']['Tables']['people']['Row'];
export type Expense = Database['public']['Tables']['expenses']['Row'];
export type ReceiptItem = Database['public']['Tables']['receipt_items']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Subscription = Database['public']['Tables']['subscriptions']['Row'];
export type Message = Database['public']['Tables']['messages']['Row'];
export type SubscriptionTransaction = Database['public']['Tables']['subscription_transactions']['Row'];


// Compositional types that join data from multiple tables
// FIX: Changed interface to type to resolve extension error with complex types.
export type Receipt = Database['public']['Tables']['receipts']['Row'] & {
  items: ReceiptItem[];
  person?: Person; // Optional person details joined from the 'people' table
};

export type Theme = 'light' | 'dark';
export type Language = 'ar' | 'fr';

export enum Page {
  Sales = 'sales',
  Purchases = 'purchases',
  Products = 'products',
  People = 'people',
  Treasury = 'treasury',
  Settings = 'settings',
  AdminUsers = 'adminUsers',
  AdminRequests = 'adminRequests',
  AdminMessages = 'adminMessages',
  AdminTreasury = 'adminTreasury',
  AdminSettings = 'adminSettings', 
}

// Enums matching database types for consistency
// FIX: Changed from `export import` to `export const` and `export type` to provide both runtime values and types.
export const ReceiptType = { sale: "sale", purchase: "purchase" } as const;
export type ReceiptType = (typeof ReceiptType)[keyof typeof ReceiptType];

export const PersonType = { customer: "customer", supplier: "supplier" } as const;
export type PersonType = (typeof PersonType)[keyof typeof PersonType];

export const PaymentStatus = { paid: "paid", unpaid: "unpaid", partial: "partial" } as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export type BillingCycle = 'monthly' | 'annually';

// Temporary placeholder types until full admin/subscription implementation
export type BusinessInfo = {
  companyName: string;
  logo: string;
  phone: string;
  email: string;
  address: string;
}

// FIX: Added 'as const' to allow using SubscriptionPlan as a value and a type.
export const SubscriptionPlan = { Free: 'free', Standard: 'standard', Pro: 'pro' } as const;
export type SubscriptionPlan = (typeof SubscriptionPlan)[keyof typeof SubscriptionPlan];

export const SubscriptionStatus = { Active: 'active', Expired: 'expired', Pending: 'pending' } as const;
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export type PlanDetails = {
    isActive: boolean;
    name: { [key in Language]: string };
    price: number;
    priceMonthly: number;
    features: { [key in Language]: string[] };
}

export type AllPlanDetails = {
    [key in SubscriptionPlan]: PlanDetails;
}

export type AdminSettings = {
    planDetails: AllPlanDetails;
    customMessages: {
        subscriptionInstructions: {
            [key in Language]: string;
        }
    }
}