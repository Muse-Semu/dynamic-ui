const API_URL = "http://localhost:8090/api/civil-cases/schemas";

const schemas = [
  {
    formKey: "plaint-filing",
    description: "Initial Plaint Filing",
    schemaDefinition: {
      type: "object",
      title: "Review & Accept Plaint",
      required: ["status", "comments"],
      properties: {
        status: {
          type: "string",
          title: "Plaint Decision",
          enum: ["ACCEPTED", "REJECTED", "RETURNED_FOR_CORRECTION"]
        },
        comments: {
          type: "string",
          title: "Review Comments",
          description: "Registrar notes on the submitted plaint"
        }
      }
    },
    uiSchema: {
      comments: { "ui:widget": "textarea", "ui:options": { "rows": 4 } }
    }
  },
  {
    formKey: "judgment-decree",
    description: "Draft Judgment & Decree",
    schemaDefinition: {
      type: "object",
      title: "Draft Judgment",
      required: ["judgmentText", "decreeText", "dateOfJudgment"],
      properties: {
        judgmentText: {
          type: "string",
          title: "Judgment Details",
          description: "Full text of the judgment"
        },
        decreeText: {
          type: "string",
          title: "Decree Instructions",
          description: "Specific actionable orders"
        },
        dateOfJudgment: {
          type: "string",
          title: "Date",
          format: "date"
        }
      }
    },
    uiSchema: {
      judgmentText: { "ui:widget": "textarea", "ui:options": { "rows": 6 } },
      decreeText: { "ui:widget": "textarea", "ui:options": { "rows": 4 } }
    }
  },
  {
    formKey: "notify",
    description: "Notify Parties",
    schemaDefinition: {
      type: "object",
      title: "Notification Details",
      required: ["notificationMethod", "sentAt"],
      properties: {
        notificationMethod: {
          type: "string",
          title: "Method",
          enum: ["EMAIL", "SMS", "PHYSICAL_LETTER"]
        },
        sentAt: {
          type: "string",
          title: "Date Sent",
          format: "date"
        },
        deliveryConfirmed: {
          type: "boolean",
          title: "Delivery Confirmed by Post/Courier",
          default: false
        }
      }
    },
    uiSchema: {}
  },
  {
    formKey: "execution-application",
    description: "Application for Execution",
    schemaDefinition: {
      type: "object",
      title: "Apply for Execution",
      required: ["executionDetails", "requestedAction"],
      properties: {
        executionDetails: {
          type: "string",
          title: "Details of non-compliance",
          description: "State how the judgment debtor has failed to comply"
        },
        requestedAction: {
          type: "string",
          title: "Requested Action",
          enum: ["ATTACHMENT_OF_PROPERTY", "ARREST_AND_DETENTION", "APPOINT_RECEIVER"]
        }
      }
    },
    uiSchema: {
      executionDetails: { "ui:widget": "textarea" }
    }
  },
  {
    formKey: "attachment-order",
    description: "Court Order for Attachment",
    schemaDefinition: {
      type: "object",
      title: "Attachment Order",
      required: ["propertyDetails", "officerAssigned"],
      properties: {
        propertyDetails: {
          type: "string",
          title: "Target Property Details",
          description: "Specify the properties to be attached"
        },
        officerAssigned: {
          type: "string",
          title: "Execution Officer Assigned"
        },
        deadline: {
          type: "string",
          title: "Execution Deadline",
          format: "date"
        }
      }
    },
    uiSchema: {
      propertyDetails: { "ui:widget": "textarea" }
    }
  },
  {
    formKey: "appeal-notice",
    description: "Process Notice of Appeal",
    schemaDefinition: {
      type: "object",
      title: "Notice of Appeal",
      required: ["appellantName", "groundsForAppeal", "appealDate"],
      properties: {
        appellantName: {
          type: "string",
          title: "Appellant"
        },
        groundsForAppeal: {
          type: "string",
          title: "Grounds for Appeal"
        },
        appealDate: {
          type: "string",
          title: "Date Filed",
          format: "date"
        }
      }
    },
    uiSchema: {
      groundsForAppeal: { "ui:widget": "textarea", "ui:options": { "rows": 4 } }
    }
  },
  {
    formKey: "hearing-session",
    description: "Hearing/Trial Session",
    schemaDefinition: {
      type: "object",
      title: "Hearing Proceedings",
      required: ["sessionNotes", "nextHearingDate"],
      properties: {
        sessionNotes: {
          type: "string",
          title: "Minutes of Session",
          description: "Record argument, testimonies, or statements"
        },
        nextHearingDate: {
          type: "string",
          title: "Next Scheduled Session",
          format: "date"
        },
        statusUpdate: {
          type: "string",
          title: "Outcome",
          enum: ["ADJOURNED", "CONCLUDED", "JUDGMENT_RESERVED"]
        }
      }
    },
    uiSchema: {
      sessionNotes: { "ui:widget": "textarea", "ui:options": { "rows": 8 } }
    }
  },
  {
    formKey: "withdrawal",
    description: "Record Withdrawal/Compromise Order",
    schemaDefinition: {
      type: "object",
      title: "Withdrawal Details",
      required: ["reason", "isCompromise"],
      properties: {
        reason: {
          type: "string",
          title: "Reason for Withdrawal"
        },
        isCompromise: {
          type: "boolean",
          title: "Is this a mutually agreed compromise?",
          default: false
        },
        compromiseTerms: {
          type: "string",
          title: "Terms of Compromise (if applicable)"
        }
      }
    },
    uiSchema: {
      reason: { "ui:widget": "textarea" },
      compromiseTerms: { "ui:widget": "textarea" }
    }
  },
  {
    formKey: "interlocutory",
    description: "Hear Interlocutory Application",
    schemaDefinition: {
      type: "object",
      title: "Interlocutory Application Ruling",
      required: ["ruling", "rulingDetails"],
      properties: {
        ruling: {
          type: "string",
          title: "Decision",
          enum: ["GRANTED", "DISMISSED", "MODIFIED"]
        },
        rulingDetails: {
          type: "string",
          title: "Rationale & Details"
        }
      }
    },
    uiSchema: {
      rulingDetails: { "ui:widget": "textarea" }
    }
  },
  {
    formKey: "summons-service",
    description: "Record Summons Service",
    schemaDefinition: {
      type: "object",
      title: "Summons Details",
      required: ["servedTo", "serviceDate", "serviceMethod"],
      properties: {
        servedTo: {
          type: "string",
          title: "Served Person's Name"
        },
        serviceDate: {
          type: "string",
          title: "Date of Service",
          format: "date"
        },
        serviceMethod: {
          type: "string",
          title: "Method",
          enum: ["PERSONAL", "SUBSTITUTED", "PUBLICATION", "REGISTERED_POST"]
        },
        officerNotes: {
          type: "string",
          title: "Officer Notes / Remarks"
        }
      }
    },
    uiSchema: {}
  },
  {
    formKey: "defense-submission",
    description: "Submit Statement of Defense",
    schemaDefinition: {
      type: "object",
      title: "Statement of Defense",
      required: ["defenseSummary", "denialOfClaims", "submittedBy"],
      properties: {
        submittedBy: {
          type: "string",
          title: "Defense Attorney Name"
        },
        defenseSummary: {
          type: "string",
          title: "Overall Statement of Defense"
        },
        denialOfClaims: {
          type: "boolean",
          title: "Are you unequivocally denying the plaintiff's claim?",
          default: true
        },
        hasCounterClaim: {
          type: "boolean",
          title: "Are you submitting a Counter-Claim?",
          default: false
        },
        counterClaimDetails: {
          type: "string",
          title: "Counter-Claim Details"
        }
      }
    },
    uiSchema: {
      defenseSummary: { "ui:widget": "textarea", "ui:options": { "rows": 4 } },
      counterClaimDetails: { "ui:widget": "textarea", "ui:options": { "rows": 4 } }
    }
  },
  {
    formKey: "cc-reply-submission",
    description: "Submit Reply to Counter-Claim",
    schemaDefinition: {
      type: "object",
      title: "Reply to Defense Counter-Claim",
      required: ["replySummary"],
      properties: {
        replySummary: {
          type: "string",
          title: "Plaintiff's Reply"
        }
      }
    },
    uiSchema: {
      replySummary: { "ui:widget": "textarea", "ui:options": { "rows": 5 } }
    }
  },
  {
    formKey: "mediation-session",
    description: "Conduct Mediation",
    schemaDefinition: {
      type: "object",
      title: "Mediation Session",
      required: ["mediatorNotes", "wasSuccessful"],
      properties: {
        mediatorNotes: {
          type: "string",
          title: "Mediator Report"
        },
        wasSuccessful: {
          type: "boolean",
          title: "Was Mediation Successful?"
        },
        settlementAgreement: {
          type: "string",
          title: "Settlement Agreement Text (If Successful)"
        }
      }
    },
    uiSchema: {
      mediatorNotes: { "ui:widget": "textarea" },
      settlementAgreement: { "ui:widget": "textarea" }
    }
  },
  {
    formKey: "objection-ruling",
    description: "Rule on Preliminary Objection",
    schemaDefinition: {
      type: "object",
      title: "Preliminary Objection Ruling",
      required: ["objectionType", "decision"],
      properties: {
        objectionType: {
          type: "string",
          title: "Type of Objection",
          enum: ["JURISDICTION", "RES_JUDICATA", "LIMITATION_PERIOD", "LACK_OF_CAUSE_OF_ACTION"]
        },
        decision: {
          type: "string",
          title: "Ruling Decision",
          enum: ["UPHELD_SUIT_DISMISSED", "REJECTED_PROCEED_TO_TRIAL", "UPHELD_RETURNED"]
        },
        reasoning: {
          type: "string",
          title: "Court Reasoning"
        }
      }
    },
    uiSchema: {
      reasoning: { "ui:widget": "textarea" }
    }
  },
  {
    formKey: "issue-framing",
    description: "Frame Issues",
    schemaDefinition: {
      type: "object",
      title: "Framing of Issues",
      required: ["issuesOfFact", "issuesOfLaw", "burdenOfProof"],
      properties: {
        issuesOfFact: {
          type: "string",
          title: "Issues of Fact to be determined"
        },
        issuesOfLaw: {
          type: "string",
          title: "Issues of Law to be determined"
        },
        burdenOfProof: {
          type: "string",
          title: "Party holding Burden of Proof",
          enum: ["PLAINTIFF", "DEFENDANT", "SHARED"]
        }
      }
    },
    uiSchema: {
      issuesOfFact: { "ui:widget": "textarea", "ui:options": { "rows": 3 } },
      issuesOfLaw: { "ui:widget": "textarea", "ui:options": { "rows": 3 } }
    }
  }
];

async function seed() {
  console.log("Starting Schema Seeding Process...");
  let count = 0;
  for (const schema of schemas) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schema)
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      console.log(`✅ Seeded: ${schema.formKey}`);
      count++;
    } catch (e) {
      console.error(`❌ Failed to seed: ${schema.formKey}. Ensure Java backend is running on 8090. Details: ${e.message}`);
    }
  }
  console.log(`🎯 Seeded ${count}/${schemas.length} schemas.`);
}

seed();
