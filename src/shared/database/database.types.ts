
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "areas": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"notes": string | null,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"owner_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"owner_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"attachments": {
                  Row: {
                    "caption": string | null,"created_at": string,"experiment_id": string | null,"id": string,"kind": string,"owner_id": string,"product_id": string | null,"project_id": string | null,"source_id": string | null,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"experiment_id"?: string | null,"id"?: string,"kind": string,"owner_id"?: string,"product_id"?: string | null,"project_id"?: string | null,"source_id"?: string | null,"storage_path": string
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"experiment_id"?: string | null,"id"?: string,"kind"?: string,"owner_id"?: string,"product_id"?: string | null,"project_id"?: string | null,"source_id"?: string | null,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attachments_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "experiments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "v_experiment_summary"
      referencedColumns: ["experiment_id"]
    },{
      foreignKeyName: "attachments_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "attachments_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"experiments": {
                  Row: {
                    "baseline_experiment_id": string | null,"conditions": string | null,"created_at": string,"formulation_id": string,"hypothesis_id": string | null,"id": string,"observations": string | null,"owner_id": string,"performed_on": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "baseline_experiment_id"?: string | null,"conditions"?: string | null,"created_at"?: string,"formulation_id": string,"hypothesis_id"?: string | null,"id"?: string,"observations"?: string | null,"owner_id"?: string,"performed_on"?: string | null,"status"?: string
                  }
                  Update: {
                    "baseline_experiment_id"?: string | null,"conditions"?: string | null,"created_at"?: string,"formulation_id"?: string,"hypothesis_id"?: string | null,"id"?: string,"observations"?: string | null,"owner_id"?: string,"performed_on"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "experiments_baseline_experiment_id_fkey"
      columns: ["baseline_experiment_id"]
isOneToOne: false
      referencedRelation: "experiments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "experiments_baseline_experiment_id_fkey"
      columns: ["baseline_experiment_id"]
isOneToOne: false
      referencedRelation: "v_experiment_summary"
      referencedColumns: ["experiment_id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "formulations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_formulation_cost"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_formulation_nutrition"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_sensory_comparison"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "experiments_hypothesis_id_fkey"
      columns: ["hypothesis_id","owner_id"]
isOneToOne: false
      referencedRelation: "hypotheses"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"findings": {
                  Row: {
                    "created_at": string,"evidence_level": string,"experiment_id": string | null,"hypothesis_id": string | null,"id": string,"owner_id": string,"project_id": string,"source_id": string | null,"statement": string,"tool_evaluation_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"evidence_level": string,"experiment_id"?: string | null,"hypothesis_id"?: string | null,"id"?: string,"owner_id"?: string,"project_id": string,"source_id"?: string | null,"statement": string,"tool_evaluation_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"evidence_level"?: string,"experiment_id"?: string | null,"hypothesis_id"?: string | null,"id"?: string,"owner_id"?: string,"project_id"?: string,"source_id"?: string | null,"statement"?: string,"tool_evaluation_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "findings_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "experiments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "findings_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "v_experiment_summary"
      referencedColumns: ["experiment_id"]
    },{
      foreignKeyName: "findings_hypothesis_id_fkey"
      columns: ["hypothesis_id"]
isOneToOne: false
      referencedRelation: "hypotheses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "findings_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "findings_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "findings_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "findings_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "findings_tool_evaluation_id_fkey"
      columns: ["tool_evaluation_id"]
isOneToOne: false
      referencedRelation: "tool_evaluations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "findings_tool_evaluation_id_fkey"
      columns: ["tool_evaluation_id"]
isOneToOne: false
      referencedRelation: "v_tool_evaluation_summary"
      referencedColumns: ["evaluation_id"]
    }
                  ]
                },"formulation_ingredients": {
                  Row: {
                    "created_at": string,"formulation_id": string,"id": string,"notes": string | null,"owner_id": string,"product_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"formulation_id": string,"id"?: string,"notes"?: string | null,"owner_id"?: string,"product_id": string,"quantity": number
                  }
                  Update: {
                    "created_at"?: string,"formulation_id"?: string,"id"?: string,"notes"?: string | null,"owner_id"?: string,"product_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "formulation_ingredients_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "formulations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulation_ingredients_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_formulation_cost"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulation_ingredients_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_formulation_nutrition"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulation_ingredients_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_sensory_comparison"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulation_ingredients_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"formulations": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"instructions": string | null,"name": string | null,"notes": string | null,"owner_id": string,"parent_id": string | null,"project_id": string,"serving_size": number | null,"serving_unit": string | null,"servings": number | null,"status": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"instructions"?: string | null,"name"?: string | null,"notes"?: string | null,"owner_id"?: string,"parent_id"?: string | null,"project_id": string,"serving_size"?: number | null,"serving_unit"?: string | null,"servings"?: number | null,"status"?: string,"version"?: number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"instructions"?: string | null,"name"?: string | null,"notes"?: string | null,"owner_id"?: string,"parent_id"?: string | null,"project_id"?: string,"serving_size"?: number | null,"serving_unit"?: string | null,"servings"?: number | null,"status"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "formulations_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "formulations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "v_formulation_cost"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulations_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "v_formulation_nutrition"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulations_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "v_sensory_comparison"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"hypotheses": {
                  Row: {
                    "created_at": string,"id": string,"owner_id": string,"project_id": string,"rationale": string | null,"statement": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"owner_id"?: string,"project_id": string,"rationale"?: string | null,"statement": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"owner_id"?: string,"project_id"?: string,"rationale"?: string | null,"statement"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hypotheses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hypotheses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hypotheses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"ingredients": {
                  Row: {
                    "category": string | null,"created_at": string,"id": string,"name": string,"notes": string | null,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"owner_id"?: string
                  }
                  Update: {
                    "category"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"owner_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"knowledge_options": {
                  Row: {
                    "cons": string | null,"created_at": string,"how": string | null,"id": string,"label": string,"owner_id": string,"position": number,"pros": string | null,"question_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cons"?: string | null,"created_at"?: string,"how"?: string | null,"id"?: string,"label": string,"owner_id"?: string,"position": number,"pros"?: string | null,"question_id": string
                  }
                  Update: {
                    "cons"?: string | null,"created_at"?: string,"how"?: string | null,"id"?: string,"label"?: string,"owner_id"?: string,"position"?: number,"pros"?: string | null,"question_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_options_question_id_owner_id_fkey"
      columns: ["question_id","owner_id"]
isOneToOne: false
      referencedRelation: "knowledge_questions"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"knowledge_questions": {
                  Row: {
                    "applied_in": string | null,"applied_on": string | null,"checked_on": string | null,"chosen_option_id": string | null,"context": string | null,"created_at": string,"decided_on": string | null,"decision": string | null,"id": string,"notes": string | null,"outcome": string | null,"outcome_notes": string | null,"owner_id": string,"position": number,"project_id": string,"project_module": string,"question": string,"recommendation": string | null,"recommended_option_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_in"?: string | null,"applied_on"?: string | null,"checked_on"?: string | null,"chosen_option_id"?: string | null,"context"?: string | null,"created_at"?: string,"decided_on"?: string | null,"decision"?: string | null,"id"?: string,"notes"?: string | null,"outcome"?: string | null,"outcome_notes"?: string | null,"owner_id"?: string,"position": number,"project_id": string,"project_module"?: never,"question": string,"recommendation"?: string | null,"recommended_option_id"?: string | null
                  }
                  Update: {
                    "applied_in"?: string | null,"applied_on"?: string | null,"checked_on"?: string | null,"chosen_option_id"?: string | null,"context"?: string | null,"created_at"?: string,"decided_on"?: string | null,"decision"?: string | null,"id"?: string,"notes"?: string | null,"outcome"?: string | null,"outcome_notes"?: string | null,"owner_id"?: string,"position"?: number,"project_id"?: string,"project_module"?: never,"question"?: string,"recommendation"?: string | null,"recommended_option_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_questions_chosen_option_id_id_owner_id_fkey"
      columns: ["chosen_option_id","id","owner_id"]
isOneToOne: false
      referencedRelation: "knowledge_options"
      referencedColumns: ["id","question_id","owner_id"]
    },{
      foreignKeyName: "knowledge_questions_project_id_owner_id_project_module_fkey"
      columns: ["project_id","owner_id","project_module"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id","owner_id","module"]
    },{
      foreignKeyName: "knowledge_questions_recommended_option_id_id_owner_id_fkey"
      columns: ["recommended_option_id","id","owner_id"]
isOneToOne: false
      referencedRelation: "knowledge_options"
      referencedColumns: ["id","question_id","owner_id"]
    }
                  ]
                },"knowledge_statements": {
                  Row: {
                    "basis": string,"created_at": string,"evidence": string | null,"id": string,"noted_on": string | null,"owner_id": string,"position": number,"question_id": string,"source_date": string | null,"source_title": string | null,"source_url": string | null,"statement": string
                  }
                  ComputedFields: never
                  Insert: {
                    "basis": string,"created_at"?: string,"evidence"?: string | null,"id"?: string,"noted_on"?: string | null,"owner_id"?: string,"position": number,"question_id": string,"source_date"?: string | null,"source_title"?: string | null,"source_url"?: string | null,"statement": string
                  }
                  Update: {
                    "basis"?: string,"created_at"?: string,"evidence"?: string | null,"id"?: string,"noted_on"?: string | null,"owner_id"?: string,"position"?: number,"question_id"?: string,"source_date"?: string | null,"source_title"?: string | null,"source_url"?: string | null,"statement"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_statements_question_id_owner_id_fkey"
      columns: ["question_id","owner_id"]
isOneToOne: false
      referencedRelation: "knowledge_questions"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"product_captures": {
                  Row: {
                    "created_at": string,"id": string,"name": string | null,"notes": string | null,"number": number,"outcome_note": string | null,"owner_id": string,"photo_count": number,"processed_at": string | null,"product_id": string | null,"status": string,"supplier": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name"?: string | null,"notes"?: string | null,"number"?: number,"outcome_note"?: string | null,"owner_id"?: string,"photo_count"?: number,"processed_at"?: string | null,"product_id"?: string | null,"status"?: string,"supplier"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string | null,"notes"?: string | null,"number"?: number,"outcome_note"?: string | null,"owner_id"?: string,"photo_count"?: number,"processed_at"?: string | null,"product_id"?: string | null,"status"?: string,"supplier"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_captures_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_nutrition": {
                  Row: {
                    "basis_quantity": number,"carbohydrates_g": number | null,"created_at": string,"energy_kcal": number | null,"fat_g": number | null,"fiber_g": number | null,"owner_id": string,"product_id": string,"protein_g": number | null,"saturated_fat_g": number | null,"sodium_mg": number | null,"source_id": string | null,"sugars_g": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "basis_quantity"?: number,"carbohydrates_g"?: number | null,"created_at"?: string,"energy_kcal"?: number | null,"fat_g"?: number | null,"fiber_g"?: number | null,"owner_id"?: string,"product_id": string,"protein_g"?: number | null,"saturated_fat_g"?: number | null,"sodium_mg"?: number | null,"source_id"?: string | null,"sugars_g"?: number | null
                  }
                  Update: {
                    "basis_quantity"?: number,"carbohydrates_g"?: number | null,"created_at"?: string,"energy_kcal"?: number | null,"fat_g"?: number | null,"fiber_g"?: number | null,"owner_id"?: string,"product_id"?: string,"protein_g"?: number | null,"saturated_fat_g"?: number | null,"sodium_mg"?: number | null,"source_id"?: string | null,"sugars_g"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_nutrition_product_id_fkey"
      columns: ["product_id"]
isOneToOne: true
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_nutrition_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"product_prices": {
                  Row: {
                    "created_at": string,"currency": string,"id": string,"in_stock": boolean | null,"notes": string | null,"observed_on": string,"owner_id": string,"price": number,"product_id": string,"source_id": string | null,"supplier_id": string | null,"void_reason": string | null,"voided_on": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"in_stock"?: boolean | null,"notes"?: string | null,"observed_on"?: string,"owner_id"?: string,"price": number,"product_id": string,"source_id"?: string | null,"supplier_id"?: string | null,"void_reason"?: string | null,"voided_on"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"in_stock"?: boolean | null,"notes"?: string | null,"observed_on"?: string,"owner_id"?: string,"price"?: number,"product_id"?: string,"source_id"?: string | null,"supplier_id"?: string | null,"void_reason"?: string | null,"voided_on"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_prices_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_prices_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_prices_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "barcode": string | null,"brand": string | null,"created_at": string,"id": string,"ingredient_id": string | null,"name": string,"notes": string | null,"owner_id": string,"package_size": number,"unit": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barcode"?: string | null,"brand"?: string | null,"created_at"?: string,"id"?: string,"ingredient_id"?: string | null,"name": string,"notes"?: string | null,"owner_id"?: string,"package_size": number,"unit": string
                  }
                  Update: {
                    "barcode"?: string | null,"brand"?: string | null,"created_at"?: string,"id"?: string,"ingredient_id"?: string | null,"name"?: string,"notes"?: string | null,"owner_id"?: string,"package_size"?: number,"unit"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    }
                  ]
                },"project_key_counters": {
                  Row: {
                    "last_number": number,"module": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_number": number,"module": string,"owner_id"?: string
                  }
                  Update: {
                    "last_number"?: number,"module"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"research_projects": {
                  Row: {
                    "area_id": string | null,"created_at": string,"id": string,"key": string,"key_number": number,"module": string,"objective": string | null,"owner_id": string,"scope": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"created_at"?: string,"id"?: string,"key"?: string,"key_number"?: number,"module"?: string,"objective"?: string | null,"owner_id"?: string,"scope"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "area_id"?: string | null,"created_at"?: string,"id"?: string,"key"?: string,"key_number"?: number,"module"?: string,"objective"?: string | null,"owner_id"?: string,"scope"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "research_projects_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    }
                  ]
                },"research_reports": {
                  Row: {
                    "content_md": string,"created_at": string,"id": string,"owner_id": string,"project_id": string,"title": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "content_md": string,"created_at"?: string,"id"?: string,"owner_id"?: string,"project_id": string,"title": string,"version": number
                  }
                  Update: {
                    "content_md"?: string,"created_at"?: string,"id"?: string,"owner_id"?: string,"project_id"?: string,"title"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "research_reports_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "research_reports_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "research_reports_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"sensory_evaluations": {
                  Row: {
                    "attribute": string,"comment": string | null,"created_at": string,"evaluator": string,"experiment_id": string,"id": string,"owner_id": string,"scale": string,"score": number
                  }
                  ComputedFields: never
                  Insert: {
                    "attribute": string,"comment"?: string | null,"created_at"?: string,"evaluator"?: string,"experiment_id": string,"id"?: string,"owner_id"?: string,"scale": string,"score": number
                  }
                  Update: {
                    "attribute"?: string,"comment"?: string | null,"created_at"?: string,"evaluator"?: string,"experiment_id"?: string,"id"?: string,"owner_id"?: string,"scale"?: string,"score"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sensory_evaluations_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "experiments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sensory_evaluations_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "v_experiment_summary"
      referencedColumns: ["experiment_id"]
    }
                  ]
                },"sources": {
                  Row: {
                    "accessed_on": string | null,"citation": string | null,"created_at": string,"id": string,"kind": string,"notes": string | null,"owner_id": string,"project_id": string | null,"title": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accessed_on"?: string | null,"citation"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"notes"?: string | null,"owner_id"?: string,"project_id"?: string | null,"title": string,"url"?: string | null
                  }
                  Update: {
                    "accessed_on"?: string | null,"citation"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"notes"?: string | null,"owner_id"?: string,"project_id"?: string | null,"title"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sources_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sources_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sources_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"location": string | null,"name": string,"notes": string | null,"owner_id": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"location"?: string | null,"name": string,"notes"?: string | null,"owner_id"?: string,"url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"location"?: string | null,"name"?: string,"notes"?: string | null,"owner_id"?: string,"url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"tool_adoptions": {
                  Row: {
                    "adopted_on": string | null,"created_at": string,"evaluation_id": string,"extent": string,"id": string,"notes": string | null,"owner_id": string,"removed_on": string | null,"tool_id": string,"version": string | null,"workspace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "adopted_on"?: string | null,"created_at"?: string,"evaluation_id": string,"extent"?: string,"id"?: string,"notes"?: string | null,"owner_id"?: string,"removed_on"?: string | null,"tool_id": string,"version"?: string | null,"workspace_id"?: string | null
                  }
                  Update: {
                    "adopted_on"?: string | null,"created_at"?: string,"evaluation_id"?: string,"extent"?: string,"id"?: string,"notes"?: string | null,"owner_id"?: string,"removed_on"?: string | null,"tool_id"?: string,"version"?: string | null,"workspace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tool_adoptions_evaluation_id_fkey"
      columns: ["evaluation_id"]
isOneToOne: false
      referencedRelation: "tool_evaluations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_adoptions_evaluation_id_fkey"
      columns: ["evaluation_id"]
isOneToOne: false
      referencedRelation: "v_tool_evaluation_summary"
      referencedColumns: ["evaluation_id"]
    },{
      foreignKeyName: "tool_adoptions_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_adoptions_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"tool_checks": {
                  Row: {
                    "basis": string,"created_at": string,"criterion": Database["public"]['Enums']["tool_criterion"],"evaluation_id": string,"evidence": string | null,"id": string,"owner_id": string,"related_tool_id": string | null,"result": string | null,"statement": string
                  }
                  ComputedFields: never
                  Insert: {
                    "basis": string,"created_at"?: string,"criterion": Database["public"]['Enums']["tool_criterion"],"evaluation_id": string,"evidence"?: string | null,"id"?: string,"owner_id"?: string,"related_tool_id"?: string | null,"result"?: string | null,"statement": string
                  }
                  Update: {
                    "basis"?: string,"created_at"?: string,"criterion"?: Database["public"]['Enums']["tool_criterion"],"evaluation_id"?: string,"evidence"?: string | null,"id"?: string,"owner_id"?: string,"related_tool_id"?: string | null,"result"?: string | null,"statement"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tool_checks_evaluation_id_fkey"
      columns: ["evaluation_id"]
isOneToOne: false
      referencedRelation: "tool_evaluations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_checks_evaluation_id_fkey"
      columns: ["evaluation_id"]
isOneToOne: false
      referencedRelation: "v_tool_evaluation_summary"
      referencedColumns: ["evaluation_id"]
    },{
      foreignKeyName: "tool_checks_related_tool_id_fkey"
      columns: ["related_tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    }
                  ]
                },"tool_evaluations": {
                  Row: {
                    "baseline_evaluation_id": string | null,"conditions": string | null,"created_at": string,"decided_on": string | null,"decision": string | null,"evaluated_on": string | null,"id": string,"limitations": string | null,"notes": string | null,"owner_id": string,"project_id": string,"question": string,"recommendation": string | null,"revision": string | null,"status": string,"tool_id": string,"workspace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "baseline_evaluation_id"?: string | null,"conditions"?: string | null,"created_at"?: string,"decided_on"?: string | null,"decision"?: string | null,"evaluated_on"?: string | null,"id"?: string,"limitations"?: string | null,"notes"?: string | null,"owner_id"?: string,"project_id": string,"question": string,"recommendation"?: string | null,"revision"?: string | null,"status"?: string,"tool_id": string,"workspace_id"?: string | null
                  }
                  Update: {
                    "baseline_evaluation_id"?: string | null,"conditions"?: string | null,"created_at"?: string,"decided_on"?: string | null,"decision"?: string | null,"evaluated_on"?: string | null,"id"?: string,"limitations"?: string | null,"notes"?: string | null,"owner_id"?: string,"project_id"?: string,"question"?: string,"recommendation"?: string | null,"revision"?: string | null,"status"?: string,"tool_id"?: string,"workspace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tool_evaluations_baseline_evaluation_id_fkey"
      columns: ["baseline_evaluation_id"]
isOneToOne: false
      referencedRelation: "tool_evaluations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_baseline_evaluation_id_fkey"
      columns: ["baseline_evaluation_id"]
isOneToOne: false
      referencedRelation: "v_tool_evaluation_summary"
      referencedColumns: ["evaluation_id"]
    },{
      foreignKeyName: "tool_evaluations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "tool_evaluations_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"tools": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"latest_checked_on": string | null,"latest_version": string | null,"license": string | null,"maintainer": string | null,"name": string,"notes": string | null,"owner_id": string,"repo_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"latest_checked_on"?: string | null,"latest_version"?: string | null,"license"?: string | null,"maintainer"?: string | null,"name": string,"notes"?: string | null,"owner_id"?: string,"repo_url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"latest_checked_on"?: string | null,"latest_version"?: string | null,"license"?: string | null,"maintainer"?: string | null,"name"?: string,"notes"?: string | null,"owner_id"?: string,"repo_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"notes": string | null,"owner_id": string,"repo_url": string | null,"stack": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"owner_id"?: string,"repo_url"?: string | null,"stack"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"owner_id"?: string,"repo_url"?: string | null,"stack"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "v_experiment_sensory": {
                  Row: {
                    "attribute": string,"avg_score": number | null,"evaluations": number | null,"experiment_id": string,"just_right": number | null,"max_score": number | null,"min_score": number | null,"scale": string,"stddev_score": number | null,"too_little": number | null,"too_much": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sensory_evaluations_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "experiments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sensory_evaluations_experiment_id_fkey"
      columns: ["experiment_id"]
isOneToOne: false
      referencedRelation: "v_experiment_summary"
      referencedColumns: ["experiment_id"]
    }
                  ]
                },"v_experiment_summary": {
                  Row: {
                    "baseline_experiment_id": string | null,"code": string,"conditions": string | null,"cost_per_serving": number | null,"evaluations": number | null,"experiment_id": string,"formulation_id": string,"hypothesis_id": string | null,"ingredients_without_price": number | null,"observations": string | null,"overall_score": number | null,"performed_on": string | null,"project_id": string,"servings": number | null,"status": string,"total_cost": number | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "experiments_baseline_experiment_id_fkey"
      columns: ["baseline_experiment_id"]
isOneToOne: false
      referencedRelation: "experiments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "experiments_baseline_experiment_id_fkey"
      columns: ["baseline_experiment_id"]
isOneToOne: false
      referencedRelation: "v_experiment_summary"
      referencedColumns: ["experiment_id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "formulations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_formulation_cost"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_formulation_nutrition"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "experiments_formulation_id_fkey"
      columns: ["formulation_id"]
isOneToOne: false
      referencedRelation: "v_sensory_comparison"
      referencedColumns: ["formulation_id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"v_formulation_cost": {
                  Row: {
                    "code": string,"cost_per_serving": number | null,"formulation_id": string,"ingredients_without_price": number | null,"project_id": string,"servings": number | null,"total_cost": number | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"v_formulation_nutrition": {
                  Row: {
                    "carbohydrates_g": number | null,"code": string,"energy_kcal": number | null,"fat_g": number | null,"fiber_g": number | null,"formulation_id": string,"ingredients_without_nutrition": number | null,"project_id": string,"protein_g": number | null,"saturated_fat_g": number | null,"servings": number | null,"sodium_mg": number | null,"sugars_g": number | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"v_knowledge_questions": {
                  Row: {
                    "applied_on": string | null,"checked_on": string | null,"chosen_option_id": string | null,"claimed_statements": number | null,"decided_on": string | null,"decision": string | null,"inferred_statements": number | null,"observed_statements": number | null,"options": number | null,"outcome": string | null,"position": number,"project_id": string,"project_key": string,"question": string,"question_id": string,"read_statements": number | null,"recommendation": string | null,"recommended_option_id": string | null,"statements": number | null,"status": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_price_history": {
                  Row: {
                    "brand": string | null,"created_at": string,"currency": string,"in_stock": boolean | null,"observed_on": string,"package_size": number,"price": number,"price_id": string,"product": string,"product_id": string,"supplier": string | null,"unit": string,"unit_cost": number | null,"void_reason": string | null,"voided_on": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "product_prices_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"v_product_unit_cost": {
                  Row: {
                    "brand": string | null,"created_at": string,"currency": string,"in_stock": boolean | null,"observed_on": string,"package_size": number,"price": number,"price_id": string,"product": string,"product_id": string,"supplier": string | null,"unit": string,"unit_cost": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "product_prices_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"v_project_list": {
                  Row: {
                    "area_id": string | null,"area_name": string | null,"created_at": string,"id": string,"key": string,"key_number": number,"module": string,"objective": string | null,"scope": string | null,"search_text": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "research_projects_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    }
                  ]
                },"v_research_context": {
                  Row: {
                    "context": Json | null,"project_id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "context"?: never,"project_id"?: string | null
                         }
                        Update: {
                           "context"?: never,"project_id"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"v_sensory_comparison": {
                  Row: {
                    "attribute": string,"avg_score": number | null,"code": string,"evaluations": number | null,"formulation_id": string,"project_id": string,"scale": string,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    }
                  ]
                },"v_tool_evaluation_summary": {
                  Row: {
                    "baseline_evaluation_id": string | null,"blocking": number | null,"checks": number | null,"criteria_without_check": number | null,"decided_on": string | null,"decision": string | null,"evaluated_on": string | null,"evaluation_id": string,"favorable": number | null,"project_id": string,"question": string,"recommendation": string | null,"revision": string | null,"status": string,"tool_id": string,"tool_kind": string,"tool_name": string,"undetermined": number | null,"unfavorable": number | null,"workspace_id": string | null,"workspace_name": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "tool_evaluations_baseline_evaluation_id_fkey"
      columns: ["baseline_evaluation_id"]
isOneToOne: false
      referencedRelation: "tool_evaluations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_baseline_evaluation_id_fkey"
      columns: ["baseline_evaluation_id"]
isOneToOne: false
      referencedRelation: "v_tool_evaluation_summary"
      referencedColumns: ["evaluation_id"]
    },{
      foreignKeyName: "tool_evaluations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "research_projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_project_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "v_research_context"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "tool_evaluations_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_evaluations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"v_tool_inventory": {
                  Row: {
                    "adopted_on": string | null,"adoption_id": string,"evaluation_id": string,"extent": string,"tool_id": string,"tool_kind": string,"tool_name": string,"version": string | null,"workspace_id": string | null,"workspace_name": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "tool_adoptions_evaluation_id_fkey"
      columns: ["evaluation_id"]
isOneToOne: false
      referencedRelation: "tool_evaluations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_adoptions_evaluation_id_fkey"
      columns: ["evaluation_id"]
isOneToOne: false
      referencedRelation: "v_tool_evaluation_summary"
      referencedColumns: ["evaluation_id"]
    },{
      foreignKeyName: "tool_adoptions_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_adoptions_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "add_product_price":
{ Args: { "p_in_stock"?: boolean,"p_notes"?: string,"p_observed_on": string,"p_price": number,"p_product_id": string,"p_source_url"?: string,"p_supplier"?: string }; Returns: string
                           },
"create_formulation_version":
{ Args: { "source_formulation_id": string }; Returns: string
                           },
"keepalive":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"merge_suppliers":
{ Args: { "p_from": string,"p_into": string }; Returns: number
                           },
"project_key_prefix":
{ Args: { "module": string }; Returns: string
                           }
          }
          Enums: {
            "tool_criterion": "license"|"maintenance"|"footprint"|"security"|"privacy"|"cost"|"overlap"|"fit"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "tool_criterion": ["license", "maintenance", "footprint", "security", "privacy", "cost", "overlap", "fit"]
          }
        }
} as const
