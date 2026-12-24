# Requirements

Track: Khidmat (Task 6). Users: a family, a caseworker, and partner organisations.
Priority: **P0** must work in the demo, **P1** is needed for a full entry, **P2** is cut first.

## R1. Tell it once (P0)
A family member records up to 60 seconds of voice, adds a photo of the estimate or paper form, or types.
- [ ] Any one of voice, photo or text is enough
- [ ] Gemini fills an editable form, and missing details appear as questions in Urdu
- [ ] The person confirms every field before sending. Nothing is submitted automatically
- [ ] If the microphone is blocked or Gemini fails, the manual form works on its own
- [ ] Need type can be medical, ration or food
- [ ] CNIC is optional. Only its hash is stored
- [ ] Two separate consent boxes, both unticked: share the need without my name, and share my full case with organisations that pledge
- [ ] After sending, the family gets a private status link it can copy

## R2. Verify once (P0)
A caseworker logs in with a PIN and sees a queue.
- [ ] Case page shows the details, the photo, and possible duplicates with reasons
- [ ] Caseworker can correct any field, including the public headline
- [ ] "I called the hospital on a number I found myself" must be ticked before a medical case can be verified
- [ ] Actions are Verify and Reject. Duplicates never block or reject automatically

## R3. Share the gap (P0)
- [ ] New cases are private
- [ ] The caseworker can choose Gap only or Full case, limited by the family's consent
- [ ] The server refuses a level the family did not agree to
- [ ] A preview shows exactly what partners will see

## R4. Fund together (P0)
- [ ] A partner joins from a QR code with an organisation name and its limit per case. It takes under 15 seconds
- [ ] Partners see shared cases with amount, remaining gap and date, and no name
- [ ] The suggested split appears, with the partner's own share already filled in and editable
- [ ] A pledge is a whole number of rupees above 0 and no more than the remaining gap
- [ ] Two pledges at the same moment can never pass the total. The late one gets a clear message with the new gap
- [ ] The host organisation can pledge too
- [ ] After pledging, a partner sees the full case only if sharing is Full and consent was given

## R5. Live family status (P0)
- [ ] The status page updates within 3 seconds of a pledge, without a refresh
- [ ] It shows a progress bar and simple steps: Received, Checked, Funding, Arranged
- [ ] At 100% it shows **علاج کا انتظام ہو گیا** / "Ilaaj ka intezam ho gaya ❤️" for medical cases, and "Madad ka intezam ho gaya ❤️" for others

## R6. Pledge tracking (P1)
- [ ] The caseworker moves each pledge through Pledged, Paid to hospital, Hospital confirmed
- [ ] Every screen says "Demo data, no real payments"

## R7. Tomorrow's meals (P1, an organiser must-have)
- [ ] A staff page shows the forecast per location and how it was worked out
- [ ] Uses seeded demo logs and `forecastMeals()`

## R8. Access log (P1)
- [ ] The case page lists who opened the full case and when

## R9. Impact panel (P2, cut first)
- [ ] Shows cases fully funded, possible duplicates flagged, and average time from request to full funding
- [ ] Every number is calculated from stored data

## R10. Demo controls (P0)
- [ ] The staff page shows a QR code for joining as a partner
- [ ] "Reset demo" asks for confirmation, then reloads the seed data

## Not building
Real payments, public donations, WhatsApp sending, a chatbot, native apps, password accounts, checks against other systems.
