# Send failed messages again

**Goal.** Messages about an order that failed to send are shown on the order page and can be sent again.

**Level.** e2e.

**Data.** C003 (carol@example.com, GB/EUR); P003 ×1.

**Control.** Mock mail provider `sendFailure` switched between `permanent` and `none` (`POST /admin/config`).

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Order page of an order with all messages sent | No failed messages block; "send again" returns 202 and changes nothing |
| 2 | Set `sendFailure = permanent`; create an order P003 ×1; request a statement | Messages `created` and `statement` Pending |
| 3 | Run the messages job | Both Failed with reason `recipient_rejected` after one attempt |
| 4 | Order page | Failed messages block lists "order created" with its reason; the statement is not listed |
| 5 | Set `sendFailure = none`; click "send again" | 202; the message Pending with attempts reset and the resend counted |
| 6 | Run the messages job | Message Sent; the failed block disappears; the mock mail provider holds one copy |

## Cases

I4, I12, I13, I14.
