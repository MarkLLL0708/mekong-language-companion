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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      bank_transactions: {
        Row: {
          account_number: string
          amount_vnd: number
          claim_id: string | null
          content: string
          direction: string
          id: string
          provider: string
          reason: string
          received_at: string
          status: string
          transaction_id: string
        }
        Insert: {
          account_number: string
          amount_vnd: number
          claim_id?: string | null
          content: string
          direction: string
          id?: string
          provider: string
          reason?: string
          received_at?: string
          status?: string
          transaction_id: string
        }
        Update: {
          account_number?: string
          amount_vnd?: number
          claim_id?: string | null
          content?: string
          direction?: string
          id?: string
          provider?: string
          reason?: string
          received_at?: string
          status?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_transactions_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "payment_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      call_gifts: {
        Row: {
          companion_id: string
          created_at: string
          credits: number
          gift_id: string
          id: string
          user_id: string
        }
        Insert: {
          companion_id: string
          created_at?: string
          credits: number
          gift_id: string
          id?: string
          user_id: string
        }
        Update: {
          companion_id?: string
          created_at?: string
          credits?: number
          gift_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_gifts_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "gift_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reaction_usage: {
        Row: {
          day: string
          used: number
          user_id: string
        }
        Insert: {
          day: string
          used?: number
          user_id: string
        }
        Update: {
          day?: string
          used?: number
          user_id?: string
        }
        Relationships: []
      }
      companion_emotional_state: {
        Row: {
          affection: number
          companion_id: string
          energy: number
          last_updated: string
          mood: string
        }
        Insert: {
          affection?: number
          companion_id: string
          energy?: number
          last_updated?: string
          mood?: string
        }
        Update: {
          affection?: number
          companion_id?: string
          energy?: number
          last_updated?: string
          mood?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_emotional_state_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: true
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companion_image_history: {
        Row: {
          companion_id: string | null
          id: string
          image_id: string | null
          image_source: string
          shown_at: string
        }
        Insert: {
          companion_id?: string | null
          id?: string
          image_id?: string | null
          image_source?: string
          shown_at?: string
        }
        Update: {
          companion_id?: string | null
          id?: string
          image_id?: string | null
          image_source?: string
          shown_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_image_history_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companion_journal_entries: {
        Row: {
          companion_id: string
          content: string
          created_at: string
          entry_date: string
          id: string
          image_id: string | null
          image_source: string | null
          mood_tag: string
          user_id: string
        }
        Insert: {
          companion_id: string
          content: string
          created_at?: string
          entry_date?: string
          id?: string
          image_id?: string | null
          image_source?: string | null
          mood_tag?: string
          user_id: string
        }
        Update: {
          companion_id?: string
          content?: string
          created_at?: string
          entry_date?: string
          id?: string
          image_id?: string | null
          image_source?: string | null
          mood_tag?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_journal_entries_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companion_memories: {
        Row: {
          category: string
          companion_id: string
          created_at: string
          fact: string
          id: string
          importance_score: number
          pinned: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          companion_id: string
          created_at?: string
          fact: string
          id?: string
          importance_score?: number
          pinned?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          companion_id?: string
          created_at?: string
          fact?: string
          id?: string
          importance_score?: number
          pinned?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_memories_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companion_messages: {
        Row: {
          companion_id: string
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
          via: string
        }
        Insert: {
          companion_id: string
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
          via?: string
        }
        Update: {
          companion_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_messages_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companion_reminders: {
        Row: {
          companion_id: string
          created_at: string
          done: boolean
          due_at: string
          id: string
          notified_at: string | null
          pushed_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          companion_id: string
          created_at?: string
          done?: boolean
          due_at: string
          id?: string
          notified_at?: string | null
          pushed_at?: string | null
          title: string
          user_id?: string
        }
        Update: {
          companion_id?: string
          created_at?: string
          done?: boolean
          due_at?: string
          id?: string
          notified_at?: string | null
          pushed_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_reminders_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
        ]
      }
      companions: {
        Row: {
          address_other: string
          address_self: string
          age_vibe: string
          character_romance_style: string
          chat_language: string
          city: string
          created_at: string
          emoji_signature: string
          gallery_urls: string[]
          id: string
          intimate_mode: boolean
          intro_video_url: string
          job: string
          last_message_at: string | null
          last_message_preview: string
          memory_summary: string
          mode: string
          name: string
          persona_gender: string
          persona_slug: string
          persona_style: string
          personality: string
          published: boolean
          region: string
          relationship_score: number
          relationship_stage: number
          romance_intensity: number
          target_gender: string
          texting_habits: Json
          user_gender: string
          user_id: string
          video_call_enabled: boolean
          vidu_avatar_image_url: string
          voice_profile_id: string | null
          welcome_enabled: boolean
        }
        Insert: {
          address_other?: string
          address_self?: string
          age_vibe: string
          character_romance_style?: string
          chat_language?: string
          city?: string
          created_at?: string
          emoji_signature?: string
          gallery_urls?: string[]
          id?: string
          intimate_mode?: boolean
          intro_video_url?: string
          job?: string
          last_message_at?: string | null
          last_message_preview?: string
          memory_summary?: string
          mode: string
          name: string
          persona_gender?: string
          persona_slug?: string
          persona_style?: string
          personality: string
          published?: boolean
          region: string
          relationship_score?: number
          relationship_stage?: number
          romance_intensity?: number
          target_gender?: string
          texting_habits?: Json
          user_gender?: string
          user_id: string
          video_call_enabled?: boolean
          vidu_avatar_image_url?: string
          voice_profile_id?: string | null
          welcome_enabled?: boolean
        }
        Update: {
          address_other?: string
          address_self?: string
          age_vibe?: string
          character_romance_style?: string
          chat_language?: string
          city?: string
          created_at?: string
          emoji_signature?: string
          gallery_urls?: string[]
          id?: string
          intimate_mode?: boolean
          intro_video_url?: string
          job?: string
          last_message_at?: string | null
          last_message_preview?: string
          memory_summary?: string
          mode?: string
          name?: string
          persona_gender?: string
          persona_slug?: string
          persona_style?: string
          personality?: string
          published?: boolean
          region?: string
          relationship_score?: number
          relationship_stage?: number
          romance_intensity?: number
          target_gender?: string
          texting_habits?: Json
          user_gender?: string
          user_id?: string
          video_call_enabled?: boolean
          vidu_avatar_image_url?: string
          voice_profile_id?: string | null
          welcome_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "companions_voice_profile_id_fkey"
            columns: ["voice_profile_id"]
            isOneToOne: false
            referencedRelation: "voice_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_packs: {
        Row: {
          credits: number | null
          description_en: string
          description_vi: string
          duration_days: number
          included_video_minutes: number
          name_en: string
          name_vi: string
          pack_type: string
          price_vnd: number
          recommended: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          credits?: number | null
          description_en?: string
          description_vi?: string
          duration_days: number
          included_video_minutes?: number
          name_en: string
          name_vi: string
          pack_type: string
          price_vnd: number
          recommended?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          credits?: number | null
          description_en?: string
          description_vi?: string
          duration_days?: number
          included_video_minutes?: number
          name_en?: string
          name_vi?: string
          pack_type?: string
          price_vnd?: number
          recommended?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      credit_wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      drama_rooms: {
        Row: {
          access: string
          cast_names: string[]
          created_at: string
          ending: string
          headline: string
          heat: number
          id: string
          lines_shown: number
          published: boolean
          quote: string
          topic: string
          unlocked: boolean
          user_id: string
          votes: number
        }
        Insert: {
          access?: string
          cast_names?: string[]
          created_at?: string
          ending?: string
          headline?: string
          heat?: number
          id?: string
          lines_shown?: number
          published?: boolean
          quote?: string
          topic?: string
          unlocked?: boolean
          user_id: string
          votes?: number
        }
        Update: {
          access?: string
          cast_names?: string[]
          created_at?: string
          ending?: string
          headline?: string
          heat?: number
          id?: string
          lines_shown?: number
          published?: boolean
          quote?: string
          topic?: string
          unlocked?: boolean
          user_id?: string
          votes?: number
        }
        Relationships: []
      }
      drama_votes: {
        Row: {
          created_at: string
          room_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drama_votes_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "drama_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_runs: {
        Row: {
          created_at: string
          created_by: string
          id: string
          judge_model: string
          model: string
          notes: Json
          overall_comment: string
          persona_slug: string
          scenario_id: string
          scenario_label: string
          scores: Json
          transcript: Json
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          judge_model: string
          model: string
          notes?: Json
          overall_comment?: string
          persona_slug: string
          scenario_id: string
          scenario_label: string
          scores?: Json
          transcript?: Json
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          judge_model?: string
          model?: string
          notes?: Json
          overall_comment?: string
          persona_slug?: string
          scenario_id?: string
          scenario_label?: string
          scores?: Json
          transcript?: Json
        }
        Relationships: []
      }
      gift_catalog: {
        Row: {
          active: boolean
          affection_boost: number
          credits: number
          id: string
          persona_gender: string
        }
        Insert: {
          active?: boolean
          affection_boost?: number
          credits: number
          id: string
          persona_gender: string
        }
        Update: {
          active?: boolean
          affection_boost?: number
          credits?: number
          id?: string
          persona_gender?: string
        }
        Relationships: []
      }
      live_room_messages: {
        Row: {
          content: string
          created_at: string
          display_name: string
          gift_emoji: string
          id: string
          kind: string
          persona_slug: string
          processed: boolean
          user_id: string | null
        }
        Insert: {
          content?: string
          created_at?: string
          display_name?: string
          gift_emoji?: string
          id?: string
          kind?: string
          persona_slug: string
          processed?: boolean
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          display_name?: string
          gift_emoji?: string
          id?: string
          kind?: string
          persona_slug?: string
          processed?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      live_room_state: {
        Row: {
          last_host_at: string
          persona_slug: string
        }
        Insert: {
          last_host_at?: string
          persona_slug: string
        }
        Update: {
          last_host_at?: string
          persona_slug?: string
        }
        Relationships: []
      }
      payment_claims: {
        Row: {
          amount_vnd: number
          confirmation_source: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          credits: number | null
          duration_days: number
          id: string
          order_code: string
          pack_type: string
          review_note: string | null
          status: string
          user_id: string
        }
        Insert: {
          amount_vnd: number
          confirmation_source?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          credits?: number | null
          duration_days: number
          id?: string
          order_code?: string
          pack_type: string
          review_note?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_vnd?: number
          confirmation_source?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          credits?: number | null
          duration_days?: number
          id?: string
          order_code?: string
          pack_type?: string
          review_note?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_claims_pack_type_fkey"
            columns: ["pack_type"]
            isOneToOne: false
            referencedRelation: "credit_packs"
            referencedColumns: ["pack_type"]
          },
          {
            foreignKeyName: "payment_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      persona_admins: {
        Row: {
          created_at: string
          note: string
          user_id: string
        }
        Insert: {
          created_at?: string
          note?: string
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string
          user_id?: string
        }
        Relationships: []
      }
      persona_image_moments: {
        Row: {
          caption_hint: string
          category: string
          companion_id: string | null
          created_at: string
          id: string
          image_url: string
          last_shown_at: string | null
          persona_id: string | null
          times_shown: number
        }
        Insert: {
          caption_hint?: string
          category?: string
          companion_id?: string | null
          created_at?: string
          id?: string
          image_url?: string
          last_shown_at?: string | null
          persona_id?: string | null
          times_shown?: number
        }
        Update: {
          caption_hint?: string
          category?: string
          companion_id?: string | null
          created_at?: string
          id?: string
          image_url?: string
          last_shown_at?: string | null
          persona_id?: string | null
          times_shown?: number
        }
        Relationships: [
          {
            foreignKeyName: "persona_image_moments_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "companions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persona_image_moments_persona_id_fkey"
            columns: ["persona_id"]
            isOneToOne: false
            referencedRelation: "personas"
            referencedColumns: ["id"]
          },
        ]
      }
      persona_moments: {
        Row: {
          caption: string
          id: string
          image_id: string
          image_source: string
          persona_id: string
          posted_at: string
          published: boolean
        }
        Insert: {
          caption?: string
          id?: string
          image_id: string
          image_source: string
          persona_id: string
          posted_at?: string
          published?: boolean
        }
        Update: {
          caption?: string
          id?: string
          image_id?: string
          image_source?: string
          persona_id?: string
          posted_at?: string
          published?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "persona_moments_persona_id_fkey"
            columns: ["persona_id"]
            isOneToOne: false
            referencedRelation: "personas"
            referencedColumns: ["id"]
          },
        ]
      }
      personas: {
        Row: {
          age_vibe: string
          backstory: string
          catchphrase: string
          character_romance_style: string
          city: string
          created_at: string
          daily_life: string
          family: string
          favorite_things: string
          gallery_urls: string[]
          id: string
          intro_video_url: string
          is_seed: boolean
          job: string
          name: string
          opinions: string
          persona_gender: string
          personality: string
          published: boolean
          quirks: string
          region: string
          slug: string
          sort_order: number
          tags: string[]
          updated_at: string
          vidu_avatar_image_url: string
        }
        Insert: {
          age_vibe?: string
          backstory?: string
          catchphrase?: string
          character_romance_style?: string
          city?: string
          created_at?: string
          daily_life?: string
          family?: string
          favorite_things?: string
          gallery_urls?: string[]
          id?: string
          intro_video_url?: string
          is_seed?: boolean
          job?: string
          name?: string
          opinions?: string
          persona_gender?: string
          personality?: string
          published?: boolean
          quirks?: string
          region?: string
          slug: string
          sort_order?: number
          tags?: string[]
          updated_at?: string
          vidu_avatar_image_url?: string
        }
        Update: {
          age_vibe?: string
          backstory?: string
          catchphrase?: string
          character_romance_style?: string
          city?: string
          created_at?: string
          daily_life?: string
          family?: string
          favorite_things?: string
          gallery_urls?: string[]
          id?: string
          intro_video_url?: string
          is_seed?: boolean
          job?: string
          name?: string
          opinions?: string
          persona_gender?: string
          personality?: string
          published?: boolean
          quirks?: string
          region?: string
          slug?: string
          sort_order?: number
          tags?: string[]
          updated_at?: string
          vidu_avatar_image_url?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age_confirmed: boolean
          age_group: string | null
          created_at: string
          default_city: string | null
          default_region: string | null
          default_target_gender: string
          gender: string
          id: string
          plan_expires_at: string | null
          plan_started_at: string | null
          plan_tier: string
          reply_language: string
          subscription_status: string
          ui_language: string
          updated_at: string
          user_gender: string
        }
        Insert: {
          age_confirmed?: boolean
          age_group?: string | null
          created_at?: string
          default_city?: string | null
          default_region?: string | null
          default_target_gender?: string
          gender?: string
          id: string
          plan_expires_at?: string | null
          plan_started_at?: string | null
          plan_tier?: string
          reply_language?: string
          subscription_status?: string
          ui_language?: string
          updated_at?: string
          user_gender?: string
        }
        Update: {
          age_confirmed?: boolean
          age_group?: string | null
          created_at?: string
          default_city?: string | null
          default_region?: string | null
          default_target_gender?: string
          gender?: string
          id?: string
          plan_expires_at?: string | null
          plan_started_at?: string | null
          plan_tier?: string
          reply_language?: string
          subscription_status?: string
          ui_language?: string
          updated_at?: string
          user_gender?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      reply_generations: {
        Row: {
          age_group: string
          city: string
          created_at: string
          id: string
          input_text: string
          mode: string
          region: string
          result: Json
          user_id: string
        }
        Insert: {
          age_group: string
          city: string
          created_at?: string
          id?: string
          input_text: string
          mode: string
          region: string
          result: Json
          user_id: string
        }
        Update: {
          age_group?: string
          city?: string
          created_at?: string
          id?: string
          input_text?: string
          mode?: string
          region?: string
          result?: Json
          user_id?: string
        }
        Relationships: []
      }
      shared_image_moments: {
        Row: {
          active: boolean
          caption_hint: string
          category: string
          created_at: string
          id: string
          image_url: string
        }
        Insert: {
          active?: boolean
          caption_hint?: string
          category?: string
          created_at?: string
          id?: string
          image_url?: string
        }
        Update: {
          active?: boolean
          caption_hint?: string
          category?: string
          created_at?: string
          id?: string
          image_url?: string
        }
        Relationships: []
      }
      usage_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_profiles: {
        Row: {
          active: boolean
          age_vibe: string
          created_at: string
          id: string
          label: string
          persona_gender: string
          provider: string
          region: string
          speed: number
          style_prompt: string
          voice_id: string
        }
        Insert: {
          active?: boolean
          age_vibe?: string
          created_at?: string
          id?: string
          label?: string
          persona_gender?: string
          provider: string
          region?: string
          speed?: number
          style_prompt?: string
          voice_id?: string
        }
        Update: {
          active?: boolean
          age_vibe?: string
          created_at?: string
          id?: string
          label?: string
          persona_gender?: string
          provider?: string
          region?: string
          speed?: number
          style_prompt?: string
          voice_id?: string
        }
        Relationships: []
      }
      voice_ratings: {
        Row: {
          accent: number
          created_at: string
          id: string
          keep_listening: number
          natural: number
          profile_id: string
          user_id: string
        }
        Insert: {
          accent: number
          created_at?: string
          id?: string
          keep_listening: number
          natural: number
          profile_id: string
          user_id: string
        }
        Update: {
          accent?: number
          created_at?: string
          id?: string
          keep_listening?: number
          natural?: number
          profile_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_ratings_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "voice_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_payment_claim: {
        Args: {
          _actor?: string
          _claim_id: string
          _note?: string
          _source: string
        }
        Returns: boolean
      }
      confirm_payment_claim: {
        Args: { _claim_id: string; _note: string }
        Returns: boolean
      }
      create_payment_claim: {
        Args: { _pack_type: string }
        Returns: {
          amount_vnd: number
          confirmation_source: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          credits: number | null
          duration_days: number
          id: string
          order_code: string
          pack_type: string
          review_note: string | null
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "payment_claims"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decay_companion_emotional_state: { Args: never; Returns: number }
      delete_user_account_data: {
        Args: { _user_id: string }
        Returns: undefined
      }
      drama_has_pass: { Args: { _uid: string }; Returns: boolean }
      drama_room_record: {
        Args: { _lines: number; _room_id: string }
        Returns: undefined
      }
      drama_room_turn: {
        Args: { _room_id: string; _user_move: boolean }
        Returns: Json
      }
      expire_plan_tiers: { Args: never; Returns: number }
      is_persona_admin: { Args: { _user_id: string }; Returns: boolean }
      mark_image_moment_shown: {
        Args: { _moment_id: string }
        Returns: undefined
      }
      process_bank_transaction: {
        Args: {
          _account_number: string
          _amount_vnd: number
          _content: string
          _direction: string
          _provider: string
          _transaction_id: string
        }
        Returns: string
      }
      publish_drama_room: {
        Args: {
          _ending: string
          _headline: string
          _heat: number
          _quote: string
          _room_id: string
        }
        Returns: boolean
      }
      record_usage: { Args: { _kind: string }; Returns: undefined }
      send_call_gift: {
        Args: { _companion_id: string; _gift_id: string }
        Returns: Json
      }
      send_chat_reaction: {
        Args: { _companion_id: string; _emoji: string }
        Returns: Json
      }
      start_drama_room: {
        Args: { _cast: string[]; _topic: string }
        Returns: Json
      }
      unlock_drama_room: { Args: { _room_id: string }; Returns: Json }
      vote_drama_room: { Args: { _room_id: string }; Returns: number }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
