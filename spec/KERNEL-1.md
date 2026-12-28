# KERNEL/1: interface specification

Licence: Apache-2.0. Copyright 2026 Kenneth E. Sweet Jr.

KERNEL/1 is the common language AgentFirmware capabilities use for what they take in and what they hand back. This document describes that interface: the shapes a caller may supply and will receive. It does not describe how any capability computes its result.

## 1. Request

One request asks for one job.

| Field | Type | Meaning |
|---|---|---|
| `task` | string, required | The needed outcome in plain words. Material may be written in the task: in quotation marks, as a JSON literal, or after a colon. |
| `goal` | string, optional | An exact output tag, for callers that already know which result they want. |
| `context` | object, optional | Supplied material, keyed by semantic tag. Values are inert JSON. |

No other field is accepted.

## 2. Observations

Every value a capability emits is a batch (array) of observations. An observation is a plain JSON object with these common fields:

| Field | Type | Meaning |
|---|---|---|
| `contract` | `"KERNEL/1"` | Always this literal. |
| `id` | string, 1–160 chars | Unique within the batch. |
| `family` | one of `entity`, `event`, `metric`, `assertion`, `document` | Which of the five shapes below this is. |
| `source` | `{ primitive: string, parents: string[] }` | The capability that produced it (or `caller` for supplied material) and the ids of the observations it consumed. |
| `detail` | inert JSON, optional | Extra material from the producer. Consumers must not depend on it. |
| `confidence` | number, optional | Present only when supplied; never invented. |

### 2.1 Families

| Family | Required fields | Optional fields |
|---|---|---|
| `entity` | `kind: string`, `label: string` | `identifiers: { [name]: string }` |
| `event` | `label: string`, `atMs: number` | `endMs: number`, `sourceRef: string` |
| `metric` | `name: string`, `subject: string`, `value: number` | `unit: string`, `order: number`, `role: string` |
| `assertion` | `subject: string`, `predicate: string`, `value: string \| number \| boolean` | `start: number`, `end: number`, `sourceRef: string` |
| `document` | `text: string`, `mediaType: string` | `url`, `sha256`, `bytes`, `fetchedAt` |

Rules a consumer can rely on:

- Sample order is stated in `order`; it is never implied by array position.
- A unit is stated in `unit` or absent; it is never guessed.
- A `document` whose `mediaType` begins `application/json` carries one JSON value in `text`.
- Same shape does not mean same meaning: a batch is identified by its semantic tag, not by its fields.

### 2.2 Limits

At most 2,000 observations per batch; ids up to 160 characters; labels up to 500; document text up to 200,000 characters; `detail` nested at most 12 deep. All numbers are finite. Values are inert JSON: no functions, dates, class instances or cycles.

### 2.3 Supplying a document

To hand a runtime a document explicitly, put a one-element batch under the tag `kernel/documents`:

```json
{
  "task": "Count the words",
  "context": {
    "kernel/documents": [
      { "contract": "KERNEL/1", "id": "caller:document:1", "family": "document",
        "text": "the quick brown fox", "mediaType": "text/plain",
        "source": { "primitive": "caller", "parents": [] } }
    ]
  }
}
```

## 3. Result (receipt)

Every call returns one JSON object. A stop is a normal result, not an exception.

| Field | Type | Meaning |
|---|---|---|
| `ok` | boolean | `true` only when a route ran to the end. |
| `code` | string | `EXECUTED`, or a named stop (section 4). |
| `detail` | string | One plain sentence. |
| `correlationId` | string | Unique per call. |
| `modelCalls` | number | Always `0`. |
| `disposed` | boolean | The pipeline built for this call has been discarded. |
| `cached` | boolean | `true` when the list of stages was reused from an earlier identical request. The stages still ran again; results are never cached. The local package starts every request clean, so here it is always `false`. |
| `attempts` | array, when a route was tried and stopped | The plan that was tried and each stage's status. |
| `goal` | string, when chosen | The output tag the request was resolved to. |
| `selection` | string, when chosen | How the job was chosen (for example by a reader of the wording). |
| `plan` | object, on success | The stages that ran, in order, each with its capability id. |
| `value` | observation batch, on success | The result. |
| `qualification` | object, when a route was attempted | Five rungs: `COMPOSED`, `CONTRACT_VALID`, `RESOLVED`, `OBSERVED`, `TASK_VERIFIED`, each `PASS`, `FAIL` or `UNREACHED`. |
| `stop` | `{ code: string }`, on some stops | The specific reason for a deliberate refusal. |

`OBSERVED` means the route ran and produced output. It does not mean the answer was checked. `TASK_VERIFIED` is reached only when an independent check exists for the task; the local runtime does not supply one.

## 4. Stop codes

| `code` | Meaning |
|---|---|
| `NO_GOAL` | The wording established no installed job. Nothing ran. |
| `AMBIGUOUS_GOAL` | More than one job fits equally. Nothing ran. |
| `INVALID_REQUEST` | The request is malformed or over a size limit. Nothing ran. |
| `NO_PLAN` | A goal was named but nothing installed can produce it from what was supplied. |
| `EXECUTION_FAILED` | A job was chosen but a stage refused its input, failed, or needed a permission the runtime does not grant. No partial result is returned. `attempts` lists each stage as `OK`, `FAILED` or `DENIED`; a denied network stage reads `DENIED` / `RISK_NOT_ALLOWED` under the attempt code `UNAUTHORIZED`. |
| `INVALID_RESULT` | A job ran but its output was outside the result contract. Nothing is returned. |
| `CANCELLED` | The caller cancelled; late output is discarded. |

A runtime may add stop codes; a caller should treat any `ok: false` as "no result".

## 5. The one tool

Over MCP a KERNEL/1 runtime lists exactly one tool:

```json
{
  "name": "firmware_execute",
  "inputSchema": {
    "type": "object",
    "properties": { "task": { "type": "string" }, "goal": { "type": "string" }, "context": { "type": "object" } },
    "required": ["task"], "additionalProperties": false
  }
}
```

The tool result is one text item holding the receipt as JSON, with `isError` set when `ok` is `false`.
