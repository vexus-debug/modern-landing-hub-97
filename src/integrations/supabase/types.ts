export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string | null
          event_type: string
          id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description: string
          entity_id?: string | null
          entity_type?: string | null
          event_type: string
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          called_at: string | null
          chair: string | null
          checked_in_at: string | null
          completed_at: string | null
          created_at: string
          id: string
          is_walk_in: boolean
          notes: string | null
          patient_id: string
          priority: string
          series_id: string | null
          staff_id: string
          started_at: string | null
          status: string
          treatment_id: string | null
          updated_at: string
          visit_reason: string | null
        }
        Insert: {
          appointment_date: string
          appointment_time: string
          called_at?: string | null
          chair?: string | null
          checked_in_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          is_walk_in?: boolean
          notes?: string | null
          patient_id: string
          priority?: string
          series_id?: string | null
          staff_id: string
          started_at?: string | null
          status?: string
          treatment_id?: string | null
          updated_at?: string
          visit_reason?: string | null
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          called_at?: string | null
          chair?: string | null
          checked_in_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          is_walk_in?: boolean
          notes?: string | null
          patient_id?: string
          priority?: string
          series_id?: string | null
          staff_id?: string
          started_at?: string | null
          status?: string
          treatment_id?: string | null
          updated_at?: string
          visit_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "recurring_appointment_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      associate_invoice_earnings: {
        Row: {
          associate_staff_id: string
          created_at: string
          earnings_amount: number
          id: string
          invoice_amount: number
          invoice_id: string
          patient_id: string
          percentage: number
          strategy: Database["public"]["Enums"]["associate_compensation_strategy"]
          updated_at: string
        }
        Insert: {
          associate_staff_id: string
          created_at?: string
          earnings_amount: number
          id?: string
          invoice_amount: number
          invoice_id: string
          patient_id: string
          percentage: number
          strategy: Database["public"]["Enums"]["associate_compensation_strategy"]
          updated_at?: string
        }
        Update: {
          associate_staff_id?: string
          created_at?: string
          earnings_amount?: number
          id?: string
          invoice_amount?: number
          invoice_id?: string
          patient_id?: string
          percentage?: number
          strategy?: Database["public"]["Enums"]["associate_compensation_strategy"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "associate_invoice_earnings_associate_staff_id_fkey"
            columns: ["associate_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_invoice_earnings_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: true
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_invoice_earnings_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_invoice_earnings_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_chairs: {
        Row: {
          created_at: string
          id: string
          name: string
          room: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          room?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          room?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      clinic_documents: {
        Row: {
          category: string
          created_at: string
          expiry_date: string | null
          file_url: string
          id: string
          notes: string | null
          title: string
          updated_at: string
          uploaded_by: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          expiry_date?: string | null
          file_url: string
          id?: string
          notes?: string | null
          title: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          expiry_date?: string | null
          file_url?: string
          id?: string
          notes?: string | null
          title?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      clinic_external_labs: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          specialties: string[] | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          specialties?: string[] | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          specialties?: string[] | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      clinic_lab_work_types: {
        Row: {
          created_at: string
          external_lab_id: string
          id: string
          is_active: boolean
          name: string
          notes: string | null
          price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          external_lab_id: string
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_lab_id?: string
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_lab_work_types_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "clinic_external_labs"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_procedures: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      clinic_settings: {
        Row: {
          address: string | null
          clinic_name: string
          closing_time: string | null
          email: string | null
          id: string
          opening_time: string | null
          phone: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          clinic_name?: string
          closing_time?: string | null
          email?: string | null
          id?: string
          opening_time?: string | null
          phone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          clinic_name?: string
          closing_time?: string | null
          email?: string | null
          id?: string
          opening_time?: string | null
          phone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      clinical_notes: {
        Row: {
          appointment_id: string | null
          assessment: string | null
          created_at: string
          created_by: string | null
          id: string
          objective: string | null
          patient_id: string
          plan: string | null
          subjective: string | null
          updated_at: string
        }
        Insert: {
          appointment_id?: string | null
          assessment?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          objective?: string | null
          patient_id: string
          plan?: string | null
          subjective?: string | null
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          assessment?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          objective?: string | null
          patient_id?: string
          plan?: string | null
          subjective?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_form_templates: {
        Row: {
          category: string
          content: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      dental_chart_entries: {
        Row: {
          created_at: string
          dentist_id: string | null
          entry_date: string
          id: string
          notes: string | null
          patient_id: string
          procedure: string
          status: string
          surfaces: string[]
          tooth_number: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          dentist_id?: string | null
          entry_date?: string
          id?: string
          notes?: string | null
          patient_id: string
          procedure: string
          status?: string
          surfaces?: string[]
          tooth_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          dentist_id?: string | null
          entry_date?: string
          id?: string
          notes?: string | null
          patient_id?: string
          procedure?: string
          status?: string
          surfaces?: string[]
          tooth_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dental_chart_entries_dentist_id_fkey"
            columns: ["dentist_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dental_chart_entries_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dental_chart_entries_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      estimates: {
        Row: {
          created_at: string
          discount_type: string
          discount_value: number
          id: string
          invoice_id: string | null
          items: Json
          notes: string | null
          patient_id: string
          status: string
          total_amount: number
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          created_at?: string
          discount_type?: string
          discount_value?: number
          id?: string
          invoice_id?: string | null
          items?: Json
          notes?: string | null
          patient_id: string
          status?: string
          total_amount?: number
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          discount_type?: string
          discount_value?: number
          id?: string
          invoice_id?: string | null
          items?: Json
          notes?: string | null
          patient_id?: string
          status?: string
          total_amount?: number
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estimates_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          expense_date: string
          id: string
          payment_method: string | null
          receipt_reference: string | null
          updated_at: string
          vendor: string
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          receipt_reference?: string | null
          updated_at?: string
          vendor?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          receipt_reference?: string | null
          updated_at?: string
          vendor?: string
        }
        Relationships: []
      }
      insurance_claims: {
        Row: {
          approved_amount: number
          claimed_amount: number
          created_at: string
          id: string
          insurer: string
          invoice_id: string | null
          notes: string | null
          patient_id: string
          policy_number: string
          preauth_code: string
          status: string
          submitted_at: string
          updated_at: string
        }
        Insert: {
          approved_amount?: number
          claimed_amount?: number
          created_at?: string
          id?: string
          insurer?: string
          invoice_id?: string | null
          notes?: string | null
          patient_id: string
          policy_number?: string
          preauth_code?: string
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          approved_amount?: number
          claimed_amount?: number
          created_at?: string
          id?: string
          insurer?: string
          invoice_id?: string | null
          notes?: string | null
          patient_id?: string
          policy_number?: string
          preauth_code?: string
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insurance_claims_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_claims_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_claims_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          category: string
          created_at: string
          expiry_date: string | null
          id: string
          image_url: string | null
          last_restocked: string | null
          min_stock: number
          name: string
          quantity: number
          sku: string | null
          supplier: string | null
          unit: string
          unit_cost: number
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          expiry_date?: string | null
          id?: string
          image_url?: string | null
          last_restocked?: string | null
          min_stock?: number
          name: string
          quantity?: number
          sku?: string | null
          supplier?: string | null
          unit?: string
          unit_cost?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          expiry_date?: string | null
          id?: string
          image_url?: string | null
          last_restocked?: string | null
          min_stock?: number
          name?: string
          quantity?: number
          sku?: string | null
          supplier?: string | null
          unit?: string
          unit_cost?: number
          updated_at?: string
        }
        Relationships: []
      }
      inventory_logs: {
        Row: {
          change_type: string
          created_at: string
          created_by: string | null
          id: string
          inventory_id: string
          new_quantity: number
          patient_id: string | null
          previous_quantity: number
          quantity_change: number
          reason: string | null
        }
        Insert: {
          change_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          inventory_id: string
          new_quantity?: number
          patient_id?: string | null
          previous_quantity?: number
          quantity_change: number
          reason?: string | null
        }
        Update: {
          change_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          inventory_id?: string
          new_quantity?: number
          patient_id?: string | null
          previous_quantity?: number
          quantity_change?: number
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_logs_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_logs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_logs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_breakdown_overrides: {
        Row: {
          associate_share: number | null
          created_at: string
          dental_sales: number | null
          examination: number | null
          invoice_id: string
          lab_cost: number | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          associate_share?: number | null
          created_at?: string
          dental_sales?: number | null
          examination?: number | null
          invoice_id: string
          lab_cost?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          associate_share?: number | null
          created_at?: string
          dental_sales?: number | null
          examination?: number | null
          invoice_id?: string
          lab_cost?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_breakdown_overrides_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: true
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          created_at: string
          description: string
          id: string
          invoice_id: string
          line_total: number
          quantity: number
          treatment_id: string | null
          unit_price: number
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          invoice_id: string
          line_total?: number
          quantity?: number
          treatment_id?: string | null
          unit_price?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          line_total?: number
          quantity?: number
          treatment_id?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          created_at: string
          discount_percent: number
          id: string
          invoice_date: string
          invoice_number: string
          notes: string | null
          patient_id: string
          payment_method: string | null
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount_paid?: number
          created_at?: string
          discount_percent?: number
          id?: string
          invoice_date?: string
          invoice_number: string
          notes?: string | null
          patient_id: string
          payment_method?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          discount_percent?: number
          id?: string
          invoice_date?: string
          invoice_number?: string
          notes?: string | null
          patient_id?: string
          payment_method?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_allocation_rules: {
        Row: {
          category: string
          created_at: string
          effective_from: string
          effective_to: string | null
          id: string
          is_active: boolean
          percentage: number
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          percentage?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      lab_case_history: {
        Row: {
          changed_by: string | null
          created_at: string
          field_changed: string
          id: string
          lab_case_id: string
          new_value: string | null
          old_value: string | null
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          field_changed: string
          id?: string
          lab_case_id: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          field_changed?: string
          id?: string
          lab_case_id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_case_history_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "lab_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_case_images: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string
          lab_case_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          lab_case_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          lab_case_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_case_images_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "lab_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_case_notes: {
        Row: {
          created_at: string
          id: string
          lab_case_id: string
          note: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          lab_case_id: string
          note: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lab_case_id?: string
          note?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_case_notes_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "lab_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_cases: {
        Row: {
          assigned_technician_id: string | null
          case_number: string
          clinic_code: string | null
          clinic_doctor_name: string | null
          completed_date: string | null
          created_at: string
          delivered_date: string | null
          delivery_method: string | null
          dentist_id: string
          discount: number | null
          due_date: string | null
          id: string
          instructions: string | null
          is_paid: boolean
          is_urgent: boolean
          job_description: string | null
          job_instructions: string[] | null
          lab_client_id: string | null
          lab_fee: number
          net_amount: number | null
          patient_id: string
          registered_by: string | null
          registered_by_name: string | null
          remark: string | null
          sent_date: string | null
          shade: string | null
          status: string
          tooth_number: number | null
          treatment_id: string | null
          updated_at: string
          work_type: string
        }
        Insert: {
          assigned_technician_id?: string | null
          case_number?: string
          clinic_code?: string | null
          clinic_doctor_name?: string | null
          completed_date?: string | null
          created_at?: string
          delivered_date?: string | null
          delivery_method?: string | null
          dentist_id: string
          discount?: number | null
          due_date?: string | null
          id?: string
          instructions?: string | null
          is_paid?: boolean
          is_urgent?: boolean
          job_description?: string | null
          job_instructions?: string[] | null
          lab_client_id?: string | null
          lab_fee?: number
          net_amount?: number | null
          patient_id: string
          registered_by?: string | null
          registered_by_name?: string | null
          remark?: string | null
          sent_date?: string | null
          shade?: string | null
          status?: string
          tooth_number?: number | null
          treatment_id?: string | null
          updated_at?: string
          work_type: string
        }
        Update: {
          assigned_technician_id?: string | null
          case_number?: string
          clinic_code?: string | null
          clinic_doctor_name?: string | null
          completed_date?: string | null
          created_at?: string
          delivered_date?: string | null
          delivery_method?: string | null
          dentist_id?: string
          discount?: number | null
          due_date?: string | null
          id?: string
          instructions?: string | null
          is_paid?: boolean
          is_urgent?: boolean
          job_description?: string | null
          job_instructions?: string[] | null
          lab_client_id?: string | null
          lab_fee?: number
          net_amount?: number | null
          patient_id?: string
          registered_by?: string | null
          registered_by_name?: string | null
          remark?: string | null
          sent_date?: string | null
          shade?: string | null
          status?: string
          tooth_number?: number | null
          treatment_id?: string | null
          updated_at?: string
          work_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_cases_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_cases_dentist_id_fkey"
            columns: ["dentist_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_cases_lab_client_id_fkey"
            columns: ["lab_client_id"]
            isOneToOne: false
            referencedRelation: "lab_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_cases_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_cases_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_cases_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_clients: {
        Row: {
          address: string | null
          clinic_code: string | null
          clinic_name: string
          created_at: string
          doctor_name: string
          email: string | null
          id: string
          notes: string | null
          phone: string | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          clinic_code?: string | null
          clinic_name: string
          created_at?: string
          doctor_name: string
          email?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          clinic_code?: string | null
          clinic_name?: string
          created_at?: string
          doctor_name?: string
          email?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      lab_invoices: {
        Row: {
          amount_paid: number
          clinic_code: string | null
          clinic_doctor_name: string | null
          created_at: string
          created_by: string | null
          deposit_amount: number
          discount: number
          due_date: string | null
          id: string
          invoice_date: string
          invoice_number: string
          lab_case_id: string | null
          notes: string | null
          patient_name: string | null
          status: string
          subtotal: number
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount_paid?: number
          clinic_code?: string | null
          clinic_doctor_name?: string | null
          created_at?: string
          created_by?: string | null
          deposit_amount?: number
          discount?: number
          due_date?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          lab_case_id?: string | null
          notes?: string | null
          patient_name?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          clinic_code?: string | null
          clinic_doctor_name?: string | null
          created_at?: string
          created_by?: string | null
          deposit_amount?: number
          discount?: number
          due_date?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          lab_case_id?: string | null
          notes?: string | null
          patient_name?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_invoices_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "lab_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_order_items: {
        Row: {
          created_at: string
          id: string
          lab_order_id: string
          notes: string | null
          total_price: number
          unit_price: number
          units: number
          work_type_id: string | null
          work_type_name: string
        }
        Insert: {
          created_at?: string
          id?: string
          lab_order_id: string
          notes?: string | null
          total_price?: number
          unit_price?: number
          units?: number
          work_type_id?: string | null
          work_type_name: string
        }
        Update: {
          created_at?: string
          id?: string
          lab_order_id?: string
          notes?: string | null
          total_price?: number
          unit_price?: number
          units?: number
          work_type_id?: string | null
          work_type_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_order_items_lab_order_id_fkey"
            columns: ["lab_order_id"]
            isOneToOne: false
            referencedRelation: "lab_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_order_items_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "clinic_lab_work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_orders: {
        Row: {
          created_at: string
          dentist_id: string
          due_date: string | null
          external_lab_id: string | null
          id: string
          lab_name: string
          lab_work_type: string
          notes: string | null
          patient_id: string
          received_date: string | null
          sent_date: string | null
          status: string
          treatment_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          dentist_id: string
          due_date?: string | null
          external_lab_id?: string | null
          id?: string
          lab_name?: string
          lab_work_type: string
          notes?: string | null
          patient_id: string
          received_date?: string | null
          sent_date?: string | null
          status?: string
          treatment_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          dentist_id?: string
          due_date?: string | null
          external_lab_id?: string | null
          id?: string
          lab_name?: string
          lab_work_type?: string
          notes?: string | null
          patient_id?: string
          received_date?: string | null
          sent_date?: string | null
          status?: string
          treatment_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_orders_dentist_id_fkey"
            columns: ["dentist_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "clinic_external_labs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_revenue_allocations: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          lab_invoice_id: string
          percentage: number
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          id?: string
          lab_invoice_id: string
          percentage: number
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          lab_invoice_id?: string
          percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "lab_revenue_allocations_lab_invoice_id_fkey"
            columns: ["lab_invoice_id"]
            isOneToOne: false
            referencedRelation: "lab_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_settings: {
        Row: {
          address: string | null
          email: string | null
          id: string
          lab_name: string
          phone: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          email?: string | null
          id?: string
          lab_name?: string
          phone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          email?: string | null
          id?: string
          lab_name?: string
          phone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ld_activity_log: {
        Row: {
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string | null
          event_type: string
          id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description: string
          entity_id?: string | null
          entity_type?: string | null
          event_type: string
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ld_addons: {
        Row: {
          amount: number
          created_at: string
          id: string
          is_active: boolean
          is_percent: boolean
          kind: string
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          is_active?: boolean
          is_percent?: boolean
          kind?: string
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          is_active?: boolean
          is_percent?: boolean
          kind?: string
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ld_case_history: {
        Row: {
          changed_by: string | null
          changed_by_name: string | null
          created_at: string
          field_changed: string
          id: string
          lab_case_id: string
          new_value: string | null
          old_value: string | null
        }
        Insert: {
          changed_by?: string | null
          changed_by_name?: string | null
          created_at?: string
          field_changed: string
          id?: string
          lab_case_id: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          changed_by?: string | null
          changed_by_name?: string | null
          created_at?: string
          field_changed?: string
          id?: string
          lab_case_id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_case_history_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_case_images: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string
          lab_case_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          lab_case_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          lab_case_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_case_images_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_case_materials: {
        Row: {
          case_id: string | null
          id: string
          inventory_id: string | null
          material_name: string
          notes: string | null
          quantity_used: number
          total_cost: number
          unit: string
          unit_cost: number
          used_at: string
          used_by: string | null
        }
        Insert: {
          case_id?: string | null
          id?: string
          inventory_id?: string | null
          material_name: string
          notes?: string | null
          quantity_used?: number
          total_cost?: number
          unit?: string
          unit_cost?: number
          used_at?: string
          used_by?: string | null
        }
        Update: {
          case_id?: string | null
          id?: string
          inventory_id?: string | null
          material_name?: string
          notes?: string | null
          quantity_used?: number
          total_cost?: number
          unit?: string
          unit_cost?: number
          used_at?: string
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_case_materials_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_case_materials_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "ld_inventory"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_case_notes: {
        Row: {
          created_at: string
          id: string
          lab_case_id: string
          note: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          lab_case_id: string
          note: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lab_case_id?: string
          note?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_case_notes_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_cases: {
        Row: {
          assigned_technician_id: string | null
          bonus_reassignment_tech_id: string | null
          case_number: string
          clasp_cost: number | null
          clasp_units: number | null
          client_id: string | null
          completed_date: string | null
          completion_type: string | null
          courier_amount: number | null
          courier_name: string | null
          created_at: string
          created_by: string | null
          date_out: string | null
          delivered_date: string | null
          delivery_method: string | null
          delivery_notes: string | null
          deposit_amount: number | null
          discount: number | null
          doctor_name: string | null
          due_date: string | null
          express_surcharge: number | null
          external_lab_discount: number
          external_lab_express_charge: number
          external_lab_id: string | null
          external_lab_unit_price: number | null
          gingival_masking: boolean | null
          gingival_masking_cost: number | null
          held_at: string | null
          hold_notes: string | null
          hold_reason: string | null
          id: string
          instructions: string | null
          is_paid: boolean
          is_urgent: boolean
          job_description: string | null
          lab_fee: number
          material: string | null
          material_lots: string[]
          net_amount: number | null
          original_technician_id: string | null
          patient_name: string
          production_stage: string
          qc_passed: boolean | null
          qc_passed_at: string | null
          qc_passed_by: string | null
          received_date: string | null
          remake_fault: string | null
          remake_notes: string | null
          remark: string | null
          repeat_of_case_id: string | null
          shade: string | null
          shade_map: Json
          stage_before_hold: string | null
          started_date: string | null
          status: string
          teeth: Json
          tooth_number: number | null
          tracking_number: string | null
          updated_at: string
          work_type_id: string | null
          work_type_name: string
        }
        Insert: {
          assigned_technician_id?: string | null
          bonus_reassignment_tech_id?: string | null
          case_number?: string
          clasp_cost?: number | null
          clasp_units?: number | null
          client_id?: string | null
          completed_date?: string | null
          completion_type?: string | null
          courier_amount?: number | null
          courier_name?: string | null
          created_at?: string
          created_by?: string | null
          date_out?: string | null
          delivered_date?: string | null
          delivery_method?: string | null
          delivery_notes?: string | null
          deposit_amount?: number | null
          discount?: number | null
          doctor_name?: string | null
          due_date?: string | null
          express_surcharge?: number | null
          external_lab_discount?: number
          external_lab_express_charge?: number
          external_lab_id?: string | null
          external_lab_unit_price?: number | null
          gingival_masking?: boolean | null
          gingival_masking_cost?: number | null
          held_at?: string | null
          hold_notes?: string | null
          hold_reason?: string | null
          id?: string
          instructions?: string | null
          is_paid?: boolean
          is_urgent?: boolean
          job_description?: string | null
          lab_fee?: number
          material?: string | null
          material_lots?: string[]
          net_amount?: number | null
          original_technician_id?: string | null
          patient_name?: string
          production_stage?: string
          qc_passed?: boolean | null
          qc_passed_at?: string | null
          qc_passed_by?: string | null
          received_date?: string | null
          remake_fault?: string | null
          remake_notes?: string | null
          remark?: string | null
          repeat_of_case_id?: string | null
          shade?: string | null
          shade_map?: Json
          stage_before_hold?: string | null
          started_date?: string | null
          status?: string
          teeth?: Json
          tooth_number?: number | null
          tracking_number?: string | null
          updated_at?: string
          work_type_id?: string | null
          work_type_name?: string
        }
        Update: {
          assigned_technician_id?: string | null
          bonus_reassignment_tech_id?: string | null
          case_number?: string
          clasp_cost?: number | null
          clasp_units?: number | null
          client_id?: string | null
          completed_date?: string | null
          completion_type?: string | null
          courier_amount?: number | null
          courier_name?: string | null
          created_at?: string
          created_by?: string | null
          date_out?: string | null
          delivered_date?: string | null
          delivery_method?: string | null
          delivery_notes?: string | null
          deposit_amount?: number | null
          discount?: number | null
          doctor_name?: string | null
          due_date?: string | null
          express_surcharge?: number | null
          external_lab_discount?: number
          external_lab_express_charge?: number
          external_lab_id?: string | null
          external_lab_unit_price?: number | null
          gingival_masking?: boolean | null
          gingival_masking_cost?: number | null
          held_at?: string | null
          hold_notes?: string | null
          hold_reason?: string | null
          id?: string
          instructions?: string | null
          is_paid?: boolean
          is_urgent?: boolean
          job_description?: string | null
          lab_fee?: number
          material?: string | null
          material_lots?: string[]
          net_amount?: number | null
          original_technician_id?: string | null
          patient_name?: string
          production_stage?: string
          qc_passed?: boolean | null
          qc_passed_at?: string | null
          qc_passed_by?: string | null
          received_date?: string | null
          remake_fault?: string | null
          remake_notes?: string | null
          remark?: string | null
          repeat_of_case_id?: string | null
          shade?: string | null
          shade_map?: Json
          stage_before_hold?: string | null
          started_date?: string | null
          status?: string
          teeth?: Json
          tooth_number?: number | null
          tracking_number?: string | null
          updated_at?: string
          work_type_id?: string | null
          work_type_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_cases_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_cases_bonus_reassignment_tech_id_fkey"
            columns: ["bonus_reassignment_tech_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_cases_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_cases_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "ld_external_labs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_cases_original_technician_id_fkey"
            columns: ["original_technician_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_cases_repeat_of_case_id_fkey"
            columns: ["repeat_of_case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_cases_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "ld_work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_client_prices: {
        Row: {
          allocation_price: number | null
          client_id: string | null
          created_at: string
          created_by: string | null
          custom_price: number
          discount_percent: number | null
          effective_from: string | null
          effective_to: string | null
          external_price: number | null
          id: string
          notes: string | null
          updated_at: string
          work_type_id: string | null
        }
        Insert: {
          allocation_price?: number | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          custom_price?: number
          discount_percent?: number | null
          effective_from?: string | null
          effective_to?: string | null
          external_price?: number | null
          id?: string
          notes?: string | null
          updated_at?: string
          work_type_id?: string | null
        }
        Update: {
          allocation_price?: number | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          custom_price?: number
          discount_percent?: number | null
          effective_from?: string | null
          effective_to?: string | null
          external_price?: number | null
          id?: string
          notes?: string | null
          updated_at?: string
          work_type_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_client_prices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_client_prices_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "ld_work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_clients: {
        Row: {
          address: string | null
          clinic_code: string | null
          clinic_name: string
          created_at: string
          credit_hold: boolean
          credit_limit: number
          doctor_name: string
          doctors: Json
          dso_name: string | null
          email: string | null
          id: string
          notes: string | null
          parent_client_id: string | null
          payment_terms_days: number
          phone: string | null
          scanner_ids: Json
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          clinic_code?: string | null
          clinic_name: string
          created_at?: string
          credit_hold?: boolean
          credit_limit?: number
          doctor_name: string
          doctors?: Json
          dso_name?: string | null
          email?: string | null
          id?: string
          notes?: string | null
          parent_client_id?: string | null
          payment_terms_days?: number
          phone?: string | null
          scanner_ids?: Json
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          clinic_code?: string | null
          clinic_name?: string
          created_at?: string
          credit_hold?: boolean
          credit_limit?: number
          doctor_name?: string
          doctors?: Json
          dso_name?: string | null
          email?: string | null
          id?: string
          notes?: string | null
          parent_client_id?: string | null
          payment_terms_days?: number
          phone?: string | null
          scanner_ids?: Json
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_clients_parent_client_id_fkey"
            columns: ["parent_client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_communications: {
        Row: {
          case_id: string | null
          client_id: string | null
          communicated_at: string
          communicated_by: string | null
          communicated_by_name: string | null
          communication_type: string
          contact_person: string | null
          content: string | null
          created_at: string
          direction: string
          follow_up_date: string | null
          follow_up_required: boolean | null
          id: string
          subject: string | null
        }
        Insert: {
          case_id?: string | null
          client_id?: string | null
          communicated_at?: string
          communicated_by?: string | null
          communicated_by_name?: string | null
          communication_type?: string
          contact_person?: string | null
          content?: string | null
          created_at?: string
          direction?: string
          follow_up_date?: string | null
          follow_up_required?: boolean | null
          id?: string
          subject?: string | null
        }
        Update: {
          case_id?: string | null
          client_id?: string | null
          communicated_at?: string
          communicated_by?: string | null
          communicated_by_name?: string | null
          communication_type?: string
          contact_person?: string | null
          content?: string | null
          created_at?: string
          direction?: string
          follow_up_date?: string | null
          follow_up_required?: boolean | null
          id?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_communications_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_communications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_credit_notes: {
        Row: {
          amount: number
          case_id: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          invoice_id: string | null
          note_number: string
          reason: string
          type: string
        }
        Insert: {
          amount?: number
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string | null
          note_number?: string
          reason?: string
          type?: string
        }
        Update: {
          amount?: number
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string | null
          note_number?: string
          reason?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_credit_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_credit_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_credit_notes_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "ld_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_digital_files: {
        Row: {
          case_id: string | null
          created_at: string
          description: string | null
          file_name: string
          file_size_kb: number | null
          file_type: string
          file_url: string
          id: string
          uploaded_by: string | null
          uploaded_by_name: string | null
        }
        Insert: {
          case_id?: string | null
          created_at?: string
          description?: string | null
          file_name: string
          file_size_kb?: number | null
          file_type?: string
          file_url: string
          id?: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Update: {
          case_id?: string | null
          created_at?: string
          description?: string | null
          file_name?: string
          file_size_kb?: number | null
          file_type?: string
          file_url?: string
          id?: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_digital_files_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_equipment: {
        Row: {
          calibration_interval_days: number | null
          created_at: string
          id: string
          last_calibrated: string | null
          location: string | null
          machine_type: string
          model: string | null
          name: string
          notes: string | null
          purchase_date: string | null
          serial_number: string | null
          status: string
          updated_at: string
          warranty_expiry: string | null
        }
        Insert: {
          calibration_interval_days?: number | null
          created_at?: string
          id?: string
          last_calibrated?: string | null
          location?: string | null
          machine_type?: string
          model?: string | null
          name: string
          notes?: string | null
          purchase_date?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
          warranty_expiry?: string | null
        }
        Update: {
          calibration_interval_days?: number | null
          created_at?: string
          id?: string
          last_calibrated?: string | null
          location?: string | null
          machine_type?: string
          model?: string | null
          name?: string
          notes?: string | null
          purchase_date?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
          warranty_expiry?: string | null
        }
        Relationships: []
      }
      ld_equipment_maintenance: {
        Row: {
          cost: number | null
          created_at: string
          created_by: string | null
          description: string | null
          equipment_id: string | null
          id: string
          maintenance_date: string
          maintenance_type: string
          next_maintenance_date: string | null
          notes: string | null
          performed_by: string | null
        }
        Insert: {
          cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          equipment_id?: string | null
          id?: string
          maintenance_date?: string
          maintenance_type?: string
          next_maintenance_date?: string | null
          notes?: string | null
          performed_by?: string | null
        }
        Update: {
          cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          equipment_id?: string | null
          id?: string
          maintenance_date?: string
          maintenance_type?: string
          next_maintenance_date?: string | null
          notes?: string | null
          performed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_equipment_maintenance_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "ld_equipment"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_expense_categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      ld_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string | null
          created_by: string | null
          description: string | null
          expense_date: string
          id: string
          payment_method: string | null
          receipt_reference: string | null
          updated_at: string | null
          vendor: string | null
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          receipt_reference?: string | null
          updated_at?: string | null
          vendor?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          receipt_reference?: string | null
          updated_at?: string | null
          vendor?: string | null
        }
        Relationships: []
      }
      ld_external_lab_bills: {
        Row: {
          amount: number
          bill_date: string
          created_at: string
          created_by: string | null
          due_date: string | null
          external_lab_id: string
          id: string
          notes: string | null
          reference: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          bill_date?: string
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          external_lab_id: string
          id?: string
          notes?: string | null
          reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          bill_date?: string
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          external_lab_id?: string
          id?: string
          notes?: string | null
          reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_external_lab_bills_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "ld_external_labs"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_external_lab_payments: {
        Row: {
          amount: number
          case_id: string | null
          created_at: string
          created_by: string | null
          external_lab_id: string
          id: string
          notes: string | null
          payment_date: string
          unit_type: string
          units: number
          updated_at: string
        }
        Insert: {
          amount?: number
          case_id?: string | null
          created_at?: string
          created_by?: string | null
          external_lab_id: string
          id?: string
          notes?: string | null
          payment_date?: string
          unit_type?: string
          units?: number
          updated_at?: string
        }
        Update: {
          amount?: number
          case_id?: string | null
          created_at?: string
          created_by?: string | null
          external_lab_id?: string
          id?: string
          notes?: string | null
          payment_date?: string
          unit_type?: string
          units?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_external_lab_payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_external_lab_payments_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "ld_external_labs"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_external_lab_prices: {
        Row: {
          created_at: string
          external_lab_id: string
          id: string
          notes: string | null
          price: number
          updated_at: string
          work_type_name: string
        }
        Insert: {
          created_at?: string
          external_lab_id: string
          id?: string
          notes?: string | null
          price?: number
          updated_at?: string
          work_type_name: string
        }
        Update: {
          created_at?: string
          external_lab_id?: string
          id?: string
          notes?: string | null
          price?: number
          updated_at?: string
          work_type_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_external_lab_prices_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "ld_external_labs"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_external_labs: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          specialties: string[] | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          specialties?: string[] | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          specialties?: string[] | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ld_inventory: {
        Row: {
          category: string
          created_at: string
          id: string
          last_restocked: string | null
          material_kind: string
          min_stock: number
          name: string
          notes: string | null
          quantity: number
          supplier: string | null
          unit: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          last_restocked?: string | null
          material_kind?: string
          min_stock?: number
          name: string
          notes?: string | null
          quantity?: number
          supplier?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          last_restocked?: string | null
          material_kind?: string
          min_stock?: number
          name?: string
          notes?: string | null
          quantity?: number
          supplier?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      ld_invoice_items: {
        Row: {
          amount_paid: number | null
          code: string | null
          created_at: string | null
          date_in: string | null
          id: string
          invoice_id: string
          job_description: string | null
          lab_case_id: string | null
          patient_name: string | null
          total_cost: number | null
          unit_price: number | null
          units: number | null
        }
        Insert: {
          amount_paid?: number | null
          code?: string | null
          created_at?: string | null
          date_in?: string | null
          id?: string
          invoice_id: string
          job_description?: string | null
          lab_case_id?: string | null
          patient_name?: string | null
          total_cost?: number | null
          unit_price?: number | null
          units?: number | null
        }
        Update: {
          amount_paid?: number | null
          code?: string | null
          created_at?: string | null
          date_in?: string | null
          id?: string
          invoice_id?: string
          job_description?: string | null
          lab_case_id?: string | null
          patient_name?: string | null
          total_cost?: number | null
          unit_price?: number | null
          units?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "ld_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_invoice_items_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_invoices: {
        Row: {
          amount_paid: number
          case_id: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          date_from: string | null
          date_to: string | null
          deposit_amount: number | null
          discount: number
          due_date: string | null
          id: string
          invoice_date: string
          invoice_number: string
          notes: string | null
          patient_name: string | null
          status: string
          subtotal: number
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount_paid?: number
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          date_from?: string | null
          date_to?: string | null
          deposit_amount?: number | null
          discount?: number
          due_date?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          notes?: string | null
          patient_name?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          date_from?: string | null
          date_to?: string | null
          deposit_amount?: number | null
          discount?: number
          due_date?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          notes?: string | null
          patient_name?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_invoices_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_material_lots: {
        Row: {
          ce_iso_mark: string | null
          created_at: string
          expiry_date: string | null
          id: string
          inventory_id: string | null
          lot_number: string
          notes: string | null
          quantity: number
          recalled: boolean
          specs: Json
          updated_at: string
        }
        Insert: {
          ce_iso_mark?: string | null
          created_at?: string
          expiry_date?: string | null
          id?: string
          inventory_id?: string | null
          lot_number: string
          notes?: string | null
          quantity?: number
          recalled?: boolean
          specs?: Json
          updated_at?: string
        }
        Update: {
          ce_iso_mark?: string | null
          created_at?: string
          expiry_date?: string | null
          id?: string
          inventory_id?: string | null
          lot_number?: string
          notes?: string | null
          quantity?: number
          recalled?: boolean
          specs?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_material_lots_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "ld_inventory"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_outsourced_cases: {
        Row: {
          actual_return_date: string | null
          case_id: string | null
          cost: number
          created_at: string
          created_by: string | null
          expected_return_date: string | null
          external_lab_id: string | null
          id: string
          inspection: Json
          notes: string | null
          resend_count: number
          sent_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          actual_return_date?: string | null
          case_id?: string | null
          cost?: number
          created_at?: string
          created_by?: string | null
          expected_return_date?: string | null
          external_lab_id?: string | null
          id?: string
          inspection?: Json
          notes?: string | null
          resend_count?: number
          sent_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_return_date?: string | null
          case_id?: string | null
          cost?: number
          created_at?: string
          created_by?: string | null
          expected_return_date?: string | null
          external_lab_id?: string | null
          id?: string
          inspection?: Json
          notes?: string | null
          resend_count?: number
          sent_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_outsourced_cases_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_outsourced_cases_external_lab_id_fkey"
            columns: ["external_lab_id"]
            isOneToOne: false
            referencedRelation: "ld_external_labs"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_payments: {
        Row: {
          amount: number
          client_id: string | null
          created_at: string
          id: string
          invoice_id: string | null
          payment_date: string
          payment_method: string
          reference: string | null
          remark: string | null
        }
        Insert: {
          amount?: number
          client_id?: string | null
          created_at?: string
          id?: string
          invoice_id?: string | null
          payment_date?: string
          payment_method?: string
          reference?: string | null
          remark?: string | null
        }
        Update: {
          amount?: number
          client_id?: string | null
          created_at?: string
          id?: string
          invoice_id?: string | null
          payment_date?: string
          payment_method?: string
          reference?: string | null
          remark?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "ld_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_pickup_schedules: {
        Row: {
          cast_count: number
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          delivery_note: string | null
          driver_name: string | null
          driver_phone: string | null
          estimated_cases: number | null
          id: string
          notes: string | null
          pickup_date: string
          pickup_time: string | null
          pickup_type: string
          proof_of_delivery_url: string | null
          receiver_name: string | null
          receiver_phone: string | null
          receiver_signature_url: string | null
          rider_user_id: string | null
          status: string
          tray_count: number
          updated_at: string
          urgency: string
        }
        Insert: {
          cast_count?: number
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          delivery_note?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          estimated_cases?: number | null
          id?: string
          notes?: string | null
          pickup_date: string
          pickup_time?: string | null
          pickup_type?: string
          proof_of_delivery_url?: string | null
          receiver_name?: string | null
          receiver_phone?: string | null
          receiver_signature_url?: string | null
          rider_user_id?: string | null
          status?: string
          tray_count?: number
          updated_at?: string
          urgency?: string
        }
        Update: {
          cast_count?: number
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          delivery_note?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          estimated_cases?: number | null
          id?: string
          notes?: string | null
          pickup_date?: string
          pickup_time?: string | null
          pickup_type?: string
          proof_of_delivery_url?: string | null
          receiver_name?: string | null
          receiver_phone?: string | null
          receiver_signature_url?: string | null
          rider_user_id?: string | null
          status?: string
          tray_count?: number
          updated_at?: string
          urgency?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_pickup_schedules_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_quality_checks: {
        Row: {
          check_item: string
          checked_at: string | null
          checked_by: string | null
          checked_by_name: string | null
          created_at: string
          id: string
          is_passed: boolean
          lab_case_id: string
          notes: string | null
        }
        Insert: {
          check_item: string
          checked_at?: string | null
          checked_by?: string | null
          checked_by_name?: string | null
          created_at?: string
          id?: string
          is_passed?: boolean
          lab_case_id: string
          notes?: string | null
        }
        Update: {
          check_item?: string
          checked_at?: string | null
          checked_by?: string | null
          checked_by_name?: string | null
          created_at?: string
          id?: string
          is_passed?: boolean
          lab_case_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_quality_checks_lab_case_id_fkey"
            columns: ["lab_case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_recurring_orders: {
        Row: {
          client_id: string | null
          created_at: string
          created_by: string | null
          frequency: string
          id: string
          instructions: string | null
          is_active: boolean
          lab_fee: number
          last_generated_date: string | null
          next_due_date: string | null
          patient_name: string
          shade: string | null
          updated_at: string
          work_type_id: string | null
          work_type_name: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          frequency?: string
          id?: string
          instructions?: string | null
          is_active?: boolean
          lab_fee?: number
          last_generated_date?: string | null
          next_due_date?: string | null
          patient_name?: string
          shade?: string | null
          updated_at?: string
          work_type_id?: string | null
          work_type_name?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          frequency?: string
          id?: string
          instructions?: string | null
          is_active?: boolean
          lab_fee?: number
          last_generated_date?: string | null
          next_due_date?: string | null
          patient_name?: string
          shade?: string | null
          updated_at?: string
          work_type_id?: string | null
          work_type_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_recurring_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_recurring_orders_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "ld_work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_remaining_categories: {
        Row: {
          category_name: string
          created_at: string
          id: string
          is_active: boolean
          percentage: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          category_name: string
          created_at?: string
          id?: string
          is_active?: boolean
          percentage?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_name?: string
          created_at?: string
          id?: string
          is_active?: boolean
          percentage?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      ld_salary_config: {
        Row: {
          basic_percentage: number
          created_at: string
          effective_from: string
          effective_to: string | null
          id: string
          output_percentage: number
          staff_id: string
          updated_at: string
        }
        Insert: {
          basic_percentage?: number
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          output_percentage?: number
          staff_id: string
          updated_at?: string
        }
        Update: {
          basic_percentage?: number
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          output_percentage?: number
          staff_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_salary_config_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_salary_deductions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          deduction_type: string
          id: string
          notes: string | null
          period_end: string
          period_start: string
          staff_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          deduction_type: string
          id?: string
          notes?: string | null
          period_end: string
          period_start: string
          staff_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          deduction_type?: string
          id?: string
          notes?: string | null
          period_end?: string
          period_start?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_salary_deductions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_settings: {
        Row: {
          address: string | null
          email: string | null
          id: string
          lab_name: string
          logo_url: string | null
          phone: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          email?: string | null
          id?: string
          lab_name?: string
          logo_url?: string | null
          phone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          email?: string | null
          id?: string
          lab_name?: string
          logo_url?: string | null
          phone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ld_shade_library: {
        Row: {
          color_hex: string | null
          created_at: string
          description: string | null
          firing_notes: string | null
          glaze_notes: string | null
          guide: string
          id: string
          image_url: string | null
          is_active: boolean
          shade_code: string
          shade_name: string
          shade_system: string
          stump_recipe: string | null
          updated_at: string
          zones: Json
        }
        Insert: {
          color_hex?: string | null
          created_at?: string
          description?: string | null
          firing_notes?: string | null
          glaze_notes?: string | null
          guide?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          shade_code: string
          shade_name: string
          shade_system?: string
          stump_recipe?: string | null
          updated_at?: string
          zones?: Json
        }
        Update: {
          color_hex?: string | null
          created_at?: string
          description?: string | null
          firing_notes?: string | null
          glaze_notes?: string | null
          guide?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          shade_code?: string
          shade_name?: string
          shade_system?: string
          stump_recipe?: string | null
          updated_at?: string
          zones?: Json
        }
        Relationships: []
      }
      ld_shared_allocations: {
        Row: {
          case_id: string
          created_at: string
          helper_tech_id: string
          id: string
          original_tech_id: string
          reason: string | null
          recorded_by: string | null
          recorded_by_name: string | null
          share_percentage: number
        }
        Insert: {
          case_id: string
          created_at?: string
          helper_tech_id: string
          id?: string
          original_tech_id: string
          reason?: string | null
          recorded_by?: string | null
          recorded_by_name?: string | null
          share_percentage?: number
        }
        Update: {
          case_id?: string
          created_at?: string
          helper_tech_id?: string
          id?: string
          original_tech_id?: string
          reason?: string | null
          recorded_by?: string | null
          recorded_by_name?: string | null
          share_percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "ld_shared_allocations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_shared_allocations_helper_tech_id_fkey"
            columns: ["helper_tech_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_shared_allocations_original_tech_id_fkey"
            columns: ["original_tech_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_shipment_cases: {
        Row: {
          case_id: string | null
          created_at: string
          id: string
          shipment_id: string | null
        }
        Insert: {
          case_id?: string | null
          created_at?: string
          id?: string
          shipment_id?: string | null
        }
        Update: {
          case_id?: string | null
          created_at?: string
          id?: string
          shipment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_shipment_cases_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_shipment_cases_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "ld_shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_shipments: {
        Row: {
          client_id: string | null
          courier_name: string | null
          created_at: string
          created_by: string | null
          delivered_at: string | null
          delivery_method: string
          dispatched_at: string | null
          dispatched_by: string | null
          id: string
          notes: string | null
          proof_of_delivery_url: string | null
          rider_user_id: string | null
          shipment_date: string
          shipment_number: string
          status: string
          total_cases: number
          tracking_number: string | null
        }
        Insert: {
          client_id?: string | null
          courier_name?: string | null
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          delivery_method?: string
          dispatched_at?: string | null
          dispatched_by?: string | null
          id?: string
          notes?: string | null
          proof_of_delivery_url?: string | null
          rider_user_id?: string | null
          shipment_date?: string
          shipment_number?: string
          status?: string
          total_cases?: number
          tracking_number?: string | null
        }
        Update: {
          client_id?: string | null
          courier_name?: string | null
          created_at?: string
          created_by?: string | null
          delivered_at?: string | null
          delivery_method?: string
          dispatched_at?: string | null
          dispatched_by?: string | null
          id?: string
          notes?: string | null
          proof_of_delivery_url?: string | null
          rider_user_id?: string | null
          shipment_date?: string
          shipment_number?: string
          status?: string
          total_cases?: number
          tracking_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_shipments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "ld_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_staff: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          role: string
          seniority_level: number | null
          specialty: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          role?: string
          seniority_level?: number | null
          specialty?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          role?: string
          seniority_level?: number | null
          specialty?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ld_staff_revenue_allocations: {
        Row: {
          allocated_amount: number | null
          allocation_type: string
          created_at: string | null
          id: string
          jobs_count: number | null
          notes: string | null
          period_end: string
          period_start: string
          staff_id: string
          total_revenue: number | null
        }
        Insert: {
          allocated_amount?: number | null
          allocation_type?: string
          created_at?: string | null
          id?: string
          jobs_count?: number | null
          notes?: string | null
          period_end: string
          period_start: string
          staff_id: string
          total_revenue?: number | null
        }
        Update: {
          allocated_amount?: number | null
          allocation_type?: string
          created_at?: string | null
          id?: string
          jobs_count?: number | null
          notes?: string | null
          period_end?: string
          period_start?: string
          staff_id?: string
          total_revenue?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_staff_revenue_allocations_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_technician_skills: {
        Row: {
          certification_date: string | null
          certified: boolean | null
          created_at: string
          id: string
          notes: string | null
          proficiency_level: string
          technician_id: string | null
          updated_at: string
          work_type_id: string | null
        }
        Insert: {
          certification_date?: string | null
          certified?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          proficiency_level?: string
          technician_id?: string | null
          updated_at?: string
          work_type_id?: string | null
        }
        Update: {
          certification_date?: string | null
          certified?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          proficiency_level?: string
          technician_id?: string | null
          updated_at?: string
          work_type_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ld_technician_skills_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "ld_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ld_technician_skills_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "ld_work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_warranties: {
        Row: {
          case_id: string | null
          claim_date: string | null
          claim_reason: string | null
          claim_resolution: string | null
          created_at: string
          end_date: string
          id: string
          notes: string | null
          start_date: string
          status: string
          updated_at: string
          warranty_months: number
        }
        Insert: {
          case_id?: string | null
          claim_date?: string | null
          claim_reason?: string | null
          claim_resolution?: string | null
          created_at?: string
          end_date: string
          id?: string
          notes?: string | null
          start_date?: string
          status?: string
          updated_at?: string
          warranty_months?: number
        }
        Update: {
          case_id?: string | null
          claim_date?: string | null
          claim_reason?: string | null
          claim_resolution?: string | null
          created_at?: string
          end_date?: string
          id?: string
          notes?: string | null
          start_date?: string
          status?: string
          updated_at?: string
          warranty_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "ld_warranties_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ld_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_work_type_prices: {
        Row: {
          allocation_price: number | null
          base_price: number
          created_at: string
          created_by: string | null
          effective_from: string
          effective_to: string | null
          id: string
          notes: string | null
          updated_at: string
          work_type_id: string
        }
        Insert: {
          allocation_price?: number | null
          base_price?: number
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          notes?: string | null
          updated_at?: string
          work_type_id: string
        }
        Update: {
          allocation_price?: number | null
          base_price?: number
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          notes?: string | null
          updated_at?: string
          work_type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ld_work_type_prices_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "ld_work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ld_work_types: {
        Row: {
          allocation_price: number | null
          base_price: number
          category: string
          created_at: string
          description: string | null
          domain: string
          estimated_days: number
          external_price: number | null
          id: string
          is_active: boolean
          min_units: number
          name: string
          per_unit: boolean
          requires_external_lab: boolean
          tier_prices: Json
          updated_at: string
        }
        Insert: {
          allocation_price?: number | null
          base_price?: number
          category?: string
          created_at?: string
          description?: string | null
          domain?: string
          estimated_days?: number
          external_price?: number | null
          id?: string
          is_active?: boolean
          min_units?: number
          name: string
          per_unit?: boolean
          requires_external_lab?: boolean
          tier_prices?: Json
          updated_at?: string
        }
        Update: {
          allocation_price?: number | null
          base_price?: number
          category?: string
          created_at?: string
          description?: string | null
          domain?: string
          estimated_days?: number
          external_price?: number | null
          id?: string
          is_active?: boolean
          min_units?: number
          name?: string
          per_unit?: boolean
          requires_external_lab?: boolean
          tier_prices?: Json
          updated_at?: string
        }
        Relationships: []
      }
      marketing_campaigns: {
        Row: {
          channel: string
          created_at: string
          created_by: string | null
          delivered_count: number
          failed_count: number
          id: string
          media_urls: string[] | null
          message_body: string
          name: string
          read_count: number
          scheduled_at: string | null
          sent_at: string | null
          status: string
          subject: string | null
          target_filter: Json | null
          template_name: string | null
          total_recipients: number
          updated_at: string
        }
        Insert: {
          channel?: string
          created_at?: string
          created_by?: string | null
          delivered_count?: number
          failed_count?: number
          id?: string
          media_urls?: string[] | null
          message_body?: string
          name: string
          read_count?: number
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          target_filter?: Json | null
          template_name?: string | null
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          created_by?: string | null
          delivered_count?: number
          failed_count?: number
          id?: string
          media_urls?: string[] | null
          message_body?: string
          name?: string
          read_count?: number
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          target_filter?: Json | null
          template_name?: string | null
          total_recipients?: number
          updated_at?: string
        }
        Relationships: []
      }
      marketing_messages: {
        Row: {
          campaign_id: string
          channel: string
          created_at: string
          delivered_at: string | null
          error_message: string | null
          id: string
          patient_id: string
          read_at: string | null
          recipient_email: string | null
          recipient_phone: string | null
          sent_at: string | null
          status: string
        }
        Insert: {
          campaign_id: string
          channel?: string
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          id?: string
          patient_id: string
          read_at?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          campaign_id?: string
          channel?: string
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          id?: string
          patient_id?: string
          read_at?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_messages_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_messages_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_templates: {
        Row: {
          body: string
          category: string
          channel: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          media_urls: string[] | null
          name: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          body?: string
          category?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          media_urls?: string[] | null
          name: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          media_urls?: string[] | null
          name?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      message_attachments: {
        Row: {
          created_at: string
          entity_id: string
          entity_label: string
          entity_type: string
          id: string
          message_id: string
        }
        Insert: {
          created_at?: string
          entity_id: string
          entity_label?: string
          entity_type: string
          id?: string
          message_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_label?: string
          entity_type?: string
          id?: string
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_recipients: {
        Row: {
          created_at: string
          id: string
          message_id: string
          read: boolean
          read_at: string | null
          recipient_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          read?: boolean
          read_at?: string | null
          recipient_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          read?: boolean
          read_at?: string | null
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_recipients_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          broadcast_role: string | null
          content: string
          created_at: string
          id: string
          is_broadcast: boolean
          sender_id: string
        }
        Insert: {
          broadcast_role?: string | null
          content: string
          created_at?: string
          id?: string
          is_broadcast?: boolean
          sender_id: string
        }
        Update: {
          broadcast_role?: string | null
          content?: string
          created_at?: string
          id?: string
          is_broadcast?: boolean
          sender_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          appointment_reminders: boolean
          id: string
          lab_completion_alerts: boolean
          low_stock_alerts: boolean
          payment_alerts: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          appointment_reminders?: boolean
          id?: string
          lab_completion_alerts?: boolean
          low_stock_alerts?: boolean
          payment_alerts?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          appointment_reminders?: boolean
          id?: string
          lab_completion_alerts?: boolean
          low_stock_alerts?: boolean
          payment_alerts?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          message: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          message?: string
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      page_events: {
        Row: {
          event_type: string
          id: string
          metadata: Json | null
          occurred_at: string
          session_id: string
          target: string | null
          visit_id: string | null
        }
        Insert: {
          event_type: string
          id?: string
          metadata?: Json | null
          occurred_at?: string
          session_id: string
          target?: string | null
          visit_id?: string | null
        }
        Update: {
          event_type?: string
          id?: string
          metadata?: Json | null
          occurred_at?: string
          session_id?: string
          target?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_events_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "page_visits"
            referencedColumns: ["id"]
          },
        ]
      }
      page_visits: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          ip: string | null
          max_scroll_depth: number | null
          path: string
          referrer: string | null
          region: string | null
          session_id: string
          started_at: string
          user_agent: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          ip?: string | null
          max_scroll_depth?: number | null
          path: string
          referrer?: string | null
          region?: string | null
          session_id: string
          started_at?: string
          user_agent?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          ip?: string | null
          max_scroll_depth?: number | null
          path?: string
          referrer?: string | null
          region?: string | null
          session_id?: string
          started_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      patient_consent_forms: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          id: string
          patient_id: string
          signature_data: string | null
          signed_at: string | null
          signer_name: string | null
          status: string
          template_id: string | null
          title: string
          treatment_plan_id: string | null
          updated_at: string
          witnessed_by: string | null
        }
        Insert: {
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          patient_id: string
          signature_data?: string | null
          signed_at?: string | null
          signer_name?: string | null
          status?: string
          template_id?: string | null
          title: string
          treatment_plan_id?: string | null
          updated_at?: string
          witnessed_by?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          patient_id?: string
          signature_data?: string | null
          signed_at?: string | null
          signer_name?: string | null
          status?: string
          template_id?: string | null
          title?: string
          treatment_plan_id?: string | null
          updated_at?: string
          witnessed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_consent_forms_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_consent_forms_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_consent_forms_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "consent_form_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_consent_forms_treatment_plan_id_fkey"
            columns: ["treatment_plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_documents: {
        Row: {
          category: string
          created_at: string
          file_url: string
          id: string
          notes: string | null
          patient_id: string
          title: string
          uploaded_by: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          file_url: string
          id?: string
          notes?: string | null
          patient_id: string
          title: string
          uploaded_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          file_url?: string
          id?: string
          notes?: string | null
          patient_id?: string
          title?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_images: {
        Row: {
          clinical_note_id: string | null
          created_at: string
          date_taken: string | null
          description: string | null
          id: string
          image_type: string
          image_url: string
          patient_id: string
          tooth_number: number | null
          uploaded_by: string | null
        }
        Insert: {
          clinical_note_id?: string | null
          created_at?: string
          date_taken?: string | null
          description?: string | null
          id?: string
          image_type?: string
          image_url: string
          patient_id: string
          tooth_number?: number | null
          uploaded_by?: string | null
        }
        Update: {
          clinical_note_id?: string | null
          created_at?: string
          date_taken?: string | null
          description?: string | null
          id?: string
          image_type?: string
          image_url?: string
          patient_id?: string
          tooth_number?: number | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_images_clinical_note_id_fkey"
            columns: ["clinical_note_id"]
            isOneToOne: false
            referencedRelation: "clinical_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_images_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_images_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_reviews: {
        Row: {
          appointment_id: string | null
          comments: string | null
          created_at: string
          dentist_id: string | null
          id: string
          patient_id: string
          rating: number
          recorded_by: string | null
          service_categories: string[] | null
        }
        Insert: {
          appointment_id?: string | null
          comments?: string | null
          created_at?: string
          dentist_id?: string | null
          id?: string
          patient_id: string
          rating: number
          recorded_by?: string | null
          service_categories?: string[] | null
        }
        Update: {
          appointment_id?: string | null
          comments?: string | null
          created_at?: string
          dentist_id?: string | null
          id?: string
          patient_id?: string
          rating?: number
          recorded_by?: string | null
          service_categories?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_reviews_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_reviews_dentist_id_fkey"
            columns: ["dentist_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_reviews_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_reviews_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          associate_staff_id: string | null
          blood_group: string | null
          clinical_alerts: string | null
          created_at: string
          created_by_staff_id: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          first_name: string
          gender: string | null
          genotype: string | null
          id: string
          insurance_provider: string | null
          last_name: string
          medical_history: string | null
          owner_type: string
          phone: string
          referral_source: string | null
          registered_date: string
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          allergies?: string | null
          associate_staff_id?: string | null
          blood_group?: string | null
          clinical_alerts?: string | null
          created_at?: string
          created_by_staff_id?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          first_name: string
          gender?: string | null
          genotype?: string | null
          id?: string
          insurance_provider?: string | null
          last_name: string
          medical_history?: string | null
          owner_type?: string
          phone?: string
          referral_source?: string | null
          registered_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          allergies?: string | null
          associate_staff_id?: string | null
          blood_group?: string | null
          clinical_alerts?: string | null
          created_at?: string
          created_by_staff_id?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          first_name?: string
          gender?: string | null
          genotype?: string | null
          id?: string
          insurance_provider?: string | null
          last_name?: string
          medical_history?: string | null
          owner_type?: string
          phone?: string
          referral_source?: string | null
          registered_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_associate_staff_id_fkey"
            columns: ["associate_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_plans: {
        Row: {
          created_at: string
          deposit: number
          frequency: string
          id: string
          installments: number
          invoice_id: string | null
          paid_amount: number
          patient_id: string
          start_date: string
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          deposit?: number
          frequency?: string
          id?: string
          installments?: number
          invoice_id?: string | null
          paid_amount?: number
          patient_id: string
          start_date?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deposit?: number
          frequency?: string
          id?: string
          installments?: number
          invoice_id?: string | null
          paid_amount?: number
          patient_id?: string
          start_date?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_plans_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          lab_cost_deducted: number
          payment_date: string
          payment_method: string
          reference: string | null
          remark: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id: string
          lab_cost_deducted?: number
          payment_date?: string
          payment_method?: string
          reference?: string | null
          remark?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          lab_cost_deducted?: number
          payment_date?: string
          payment_method?: string
          reference?: string | null
          remark?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_medications: {
        Row: {
          created_at: string
          dosage: string
          duration: string
          frequency: string
          id: string
          name: string
          prescription_id: string
          route: string
        }
        Insert: {
          created_at?: string
          dosage?: string
          duration?: string
          frequency?: string
          id?: string
          name: string
          prescription_id: string
          route?: string
        }
        Update: {
          created_at?: string
          dosage?: string
          duration?: string
          frequency?: string
          id?: string
          name?: string
          prescription_id?: string
          route?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_medications_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          created_at: string
          dentist_id: string
          diagnosis: string | null
          doctor_signature: string | null
          id: string
          notes: string | null
          patient_id: string
          prescription_date: string
          signed_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          dentist_id: string
          diagnosis?: string | null
          doctor_signature?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          prescription_date?: string
          signed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          dentist_id?: string
          diagnosis?: string | null
          doctor_signature?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          prescription_date?: string
          signed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_dentist_id_fkey"
            columns: ["dentist_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      product_orders: {
        Row: {
          approved_by: string | null
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string
          id: string
          notes: string | null
          product_id: string | null
          product_name: string
          quantity: number
          status: string
          total_amount: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          id?: string
          notes?: string | null
          product_id?: string | null
          product_name: string
          quantity?: number
          status?: string
          total_amount?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          id?: string
          notes?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          status?: string
          total_amount?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          in_stock: boolean | null
          name: string
          price: number
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          in_stock?: boolean | null
          name: string
          price?: number
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          in_stock?: boolean | null
          name?: string
          price?: number
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchase_orders: {
        Row: {
          created_at: string
          expected_date: string | null
          id: string
          items: Json
          notes: string | null
          order_date: string
          po_number: string
          received_date: string | null
          status: string
          supplier_id: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          expected_date?: string | null
          id?: string
          items?: Json
          notes?: string | null
          order_date?: string
          po_number?: string
          received_date?: string | null
          status?: string
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          expected_date?: string | null
          id?: string
          items?: Json
          notes?: string | null
          order_date?: string
          po_number?: string
          received_date?: string | null
          status?: string
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_appointment_rules: {
        Row: {
          chair: string | null
          created_at: string
          created_by: string | null
          day_of_week: number | null
          end_date: string | null
          frequency: string
          id: string
          is_active: boolean
          notes: string | null
          occurrences: number | null
          patient_id: string
          staff_id: string
          treatment_id: string | null
        }
        Insert: {
          chair?: string | null
          created_at?: string
          created_by?: string | null
          day_of_week?: number | null
          end_date?: string | null
          frequency?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          occurrences?: number | null
          patient_id: string
          staff_id: string
          treatment_id?: string | null
        }
        Update: {
          chair?: string | null
          created_at?: string
          created_by?: string | null
          day_of_week?: number | null
          end_date?: string | null
          frequency?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          occurrences?: number | null
          patient_id?: string
          staff_id?: string
          treatment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recurring_appointment_rules_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_appointment_rules_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_appointment_rules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_appointment_rules_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      registration_fees: {
        Row: {
          amount: number
          created_at: string
          id: string
          notes: string | null
          patient_id: string
          payment_date: string
          payment_method: string | null
          recorded_by: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          patient_id: string
          payment_date?: string
          payment_method?: string | null
          recorded_by?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          patient_id?: string
          payment_date?: string
          payment_method?: string | null
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registration_fees_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registration_fees_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_allocation_rules: {
        Row: {
          category: string
          created_at: string
          effective_from: string
          effective_to: string | null
          id: string
          is_active: boolean
          percentage: number
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          percentage?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      revenue_allocations: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          payment_id: string
          percentage: number
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          id?: string
          payment_id: string
          percentage: number
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          payment_id?: string
          percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "revenue_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          compensation_flat_amount: number | null
          compensation_percentage: number | null
          compensation_strategy:
            | Database["public"]["Enums"]["associate_compensation_strategy"]
            | null
          compensation_type: string | null
          created_at: string
          email: string | null
          full_name: string
          has_indemnity: boolean
          id: string
          indemnity_certificate_url: string | null
          indemnity_expiry: string | null
          indemnity_policy_number: string | null
          indemnity_provider: string | null
          phone: string | null
          role: string
          specialty: string | null
          staff_type: string
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          compensation_flat_amount?: number | null
          compensation_percentage?: number | null
          compensation_strategy?:
            | Database["public"]["Enums"]["associate_compensation_strategy"]
            | null
          compensation_type?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          has_indemnity?: boolean
          id?: string
          indemnity_certificate_url?: string | null
          indemnity_expiry?: string | null
          indemnity_policy_number?: string | null
          indemnity_provider?: string | null
          phone?: string | null
          role?: string
          specialty?: string | null
          staff_type?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          compensation_flat_amount?: number | null
          compensation_percentage?: number | null
          compensation_strategy?:
            | Database["public"]["Enums"]["associate_compensation_strategy"]
            | null
          compensation_type?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          has_indemnity?: boolean
          id?: string
          indemnity_certificate_url?: string | null
          indemnity_expiry?: string | null
          indemnity_policy_number?: string | null
          indemnity_provider?: string | null
          phone?: string | null
          role?: string
          specialty?: string | null
          staff_type?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      staff_allocation_rules: {
        Row: {
          created_at: string
          effective_from: string
          effective_to: string | null
          id: string
          is_active: boolean
          percentage: number
          role_title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          percentage?: number
          role_title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          percentage?: number
          role_title?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_chair_rental_procedures: {
        Row: {
          created_at: string
          id: string
          procedure_id: string
          staff_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          procedure_id: string
          staff_id: string
        }
        Update: {
          created_at?: string
          id?: string
          procedure_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_chair_rental_procedures_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "clinic_procedures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_chair_rental_procedures_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_revenue_allocations: {
        Row: {
          amount: number
          created_at: string
          id: string
          payment_id: string
          percentage: number
          role_title: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          payment_id: string
          percentage: number
          role_title: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          payment_id?: string
          percentage?: number
          role_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_revenue_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_schedules: {
        Row: {
          break_end: string | null
          break_start: string | null
          chair: string | null
          created_at: string
          day_of_week: number
          id: string
          is_working: boolean
          shift_end: string
          shift_start: string
          staff_id: string
          updated_at: string
        }
        Insert: {
          break_end?: string | null
          break_start?: string | null
          chair?: string | null
          created_at?: string
          day_of_week: number
          id?: string
          is_working?: boolean
          shift_end?: string
          shift_start?: string
          staff_id: string
          updated_at?: string
        }
        Update: {
          break_end?: string | null
          break_start?: string | null
          chair?: string | null
          created_at?: string
          day_of_week?: number
          id?: string
          is_working?: boolean
          shift_end?: string
          shift_start?: string
          staff_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_schedules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          name: string
          payment_terms: string | null
          phone: string | null
          rating: number
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          payment_terms?: string | null
          phone?: string | null
          rating?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          payment_terms?: string | null
          phone?: string | null
          rating?: number
          updated_at?: string
        }
        Relationships: []
      }
      treatment_material_recipes: {
        Row: {
          created_at: string
          id: string
          inventory_id: string
          notes: string | null
          quantity_required: number
          treatment_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          inventory_id: string
          notes?: string | null
          quantity_required?: number
          treatment_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          inventory_id?: string
          notes?: string | null
          quantity_required?: number
          treatment_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_material_recipes_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_procedures: {
        Row: {
          completed_date: string | null
          created_at: string
          discount: number
          estimated_cost: number | null
          id: string
          insurance_coverage: number
          phase: number
          plan_id: string
          procedure_name: string
          status: string
          surfaces: string[]
          tooth_number: number | null
        }
        Insert: {
          completed_date?: string | null
          created_at?: string
          discount?: number
          estimated_cost?: number | null
          id?: string
          insurance_coverage?: number
          phase?: number
          plan_id: string
          procedure_name: string
          status?: string
          surfaces?: string[]
          tooth_number?: number | null
        }
        Update: {
          completed_date?: string | null
          created_at?: string
          discount?: number
          estimated_cost?: number | null
          id?: string
          insurance_coverage?: number
          phase?: number
          plan_id?: string
          procedure_name?: string
          status?: string
          surfaces?: string[]
          tooth_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plan_procedures_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plans: {
        Row: {
          acceptance_signature: string | null
          accepted_at: string | null
          accepted_by_name: string | null
          consent_date: string | null
          consent_status: string | null
          created_at: string
          estimated_end: string | null
          id: string
          name: string
          notes: string | null
          paid_amount: number
          patient_id: string
          presented_at: string | null
          start_date: string
          status: string
          total_cost: number
          updated_at: string
        }
        Insert: {
          acceptance_signature?: string | null
          accepted_at?: string | null
          accepted_by_name?: string | null
          consent_date?: string | null
          consent_status?: string | null
          created_at?: string
          estimated_end?: string | null
          id?: string
          name: string
          notes?: string | null
          paid_amount?: number
          patient_id: string
          presented_at?: string | null
          start_date?: string
          status?: string
          total_cost?: number
          updated_at?: string
        }
        Update: {
          acceptance_signature?: string | null
          accepted_at?: string | null
          accepted_by_name?: string | null
          consent_date?: string | null
          consent_status?: string | null
          created_at?: string
          estimated_end?: string | null
          id?: string
          name?: string
          notes?: string | null
          paid_amount?: number
          patient_id?: string
          presented_at?: string | null
          start_date?: string
          status?: string
          total_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients_central"
            referencedColumns: ["id"]
          },
        ]
      }
      treatments: {
        Row: {
          category: string
          created_at: string
          description: string | null
          duration: string | null
          id: string
          name: string
          price: number
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          name: string
          price?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      war_chest_entries: {
        Row: {
          created_at: string
          excess_amount: number
          id: string
          payment_id: string
        }
        Insert: {
          created_at?: string
          excess_amount?: number
          id?: string
          payment_id: string
        }
        Update: {
          created_at?: string
          excess_amount?: number
          id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "war_chest_entries_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content: {
        Row: {
          content_type: string
          content_value: string
          created_at: string
          display_order: number
          id: string
          label: string
          section_group: string
          section_key: string
          updated_at: string
        }
        Insert: {
          content_type?: string
          content_value?: string
          created_at?: string
          display_order?: number
          id?: string
          label?: string
          section_group?: string
          section_key: string
          updated_at?: string
        }
        Update: {
          content_type?: string
          content_value?: string
          created_at?: string
          display_order?: number
          id?: string
          label?: string
          section_group?: string
          section_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      website_faqs: {
        Row: {
          answer: string
          category: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          question: string
          updated_at: string
        }
        Insert: {
          answer: string
          category?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          question: string
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          question?: string
          updated_at?: string
        }
        Relationships: []
      }
      website_gallery: {
        Row: {
          before_image_url: string | null
          category: string
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string
          is_active: boolean
          title: string
          updated_at: string
        }
        Insert: {
          before_image_url?: string | null
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url: string
          is_active?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          before_image_url?: string | null
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string
          is_active?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      website_promotions: {
        Row: {
          badge_text: string | null
          created_at: string
          cta_text: string | null
          description: string
          discount_percent: number
          end_date: string | null
          id: string
          image_url: string | null
          included_services: string[] | null
          is_active: boolean
          promo_type: string
          start_date: string | null
          terms: string | null
          title: string
          updated_at: string
        }
        Insert: {
          badge_text?: string | null
          created_at?: string
          cta_text?: string | null
          description?: string
          discount_percent?: number
          end_date?: string | null
          id?: string
          image_url?: string | null
          included_services?: string[] | null
          is_active?: boolean
          promo_type?: string
          start_date?: string | null
          terms?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          badge_text?: string | null
          created_at?: string
          cta_text?: string | null
          description?: string
          discount_percent?: number
          end_date?: string | null
          id?: string
          image_url?: string | null
          included_services?: string[] | null
          is_active?: boolean
          promo_type?: string
          start_date?: string | null
          terms?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      website_team_members: {
        Row: {
          bio: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          role: string
          specialties: string[] | null
          updated_at: string
        }
        Insert: {
          bio?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          role?: string
          specialties?: string[] | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          role?: string
          specialties?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      website_testimonials: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          rating: number
          role: string
          text: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          rating?: number
          role?: string
          text: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          rating?: number
          role?: string
          text?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      patients_central: {
        Row: {
          address: string | null
          associate_name: string | null
          associate_staff_id: string | null
          blood_group: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          first_name: string | null
          gender: string | null
          id: string | null
          last_name: string | null
          last_visit_date: string | null
          owner_type: string | null
          phone: string | null
          registered_date: string | null
          status: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_associate_staff_id_fkey"
            columns: ["associate_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      adjust_stock: {
        Args: {
          _change_type: string
          _delta: number
          _inventory_id: string
          _patient_id?: string
          _reason?: string
        }
        Returns: number
      }
      can_manage_stock: { Args: never; Returns: boolean }
      deduct_recipe_materials: {
        Args: { _patient_id?: string; _treatment_name: string }
        Returns: number
      }
      get_current_staff_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_message_recipient: {
        Args: { _message_id: string; _user_id: string }
        Returns: boolean
      }
      is_message_sender: {
        Args: { _message_id: string; _user_id: string }
        Returns: boolean
      }
      is_patient_associate_owner: {
        Args: { _associate_staff_id: string }
        Returns: boolean
      }
      ld_is_rider_only: { Args: { _uid: string }; Returns: boolean }
      ld_rider_cases: {
        Args: never
        Returns: {
          assigned_technician_id: string
          case_number: string
          client: Json
          client_id: string
          completed_date: string
          courier_name: string
          created_at: string
          delivered_date: string
          delivery_method: string
          delivery_notes: string
          doctor_name: string
          due_date: string
          id: string
          instructions: string
          is_urgent: boolean
          patient_name: string
          production_stage: string
          qc_passed: boolean
          received_date: string
          status: string
          technician: Json
          tracking_number: string
          work_type: Json
          work_type_name: string
        }[]
      }
      ld_rider_set_status: {
        Args: { _case_id: string; _status: string }
        Returns: undefined
      }
      receive_purchase_order: {
        Args: { _po_id: string; _received?: Json }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "dentist"
        | "assistant"
        | "hygienist"
        | "receptionist"
        | "accountant"
        | "lab_technician"
        | "lab_entry_clerk"
        | "lab_manager"
        | "associate_dentist"
        | "dispatch_rider"
      associate_compensation_strategy:
        | "materials_excluded"
        | "materials_included"
        | "machine_materials_40_60"
        | "machine_only_60_40"
        | "machine_materials_30_70"
        | "machine_only_70_30"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "dentist",
        "assistant",
        "hygienist",
        "receptionist",
        "accountant",
        "lab_technician",
        "lab_entry_clerk",
        "lab_manager",
        "associate_dentist",
        "dispatch_rider",
      ],
      associate_compensation_strategy: [
        "materials_excluded",
        "materials_included",
        "machine_materials_40_60",
        "machine_only_60_40",
        "machine_materials_30_70",
        "machine_only_70_30",
      ],
    },
  },
} as const
