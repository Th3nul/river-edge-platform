# River Edge Platform - Engineering Instructions

## Project mission

Build a secure, maintainable hospitality management platform
for River Edge Bungalow.

## Architecture

- Maintain a single modular-monolith Spring Boot backend.
- Use Java 21, PostgreSQL and Flyway.
- Use separate Next.js public and administrative websites.
- Use React Native and Expo for private mobile applications.
- Keep business rules and authorization in the backend.
- Use versioned REST API contracts.

## Requirements

- Booking.com reservations are entered manually.
- External availability updates are performed manually.
- Do not implement automatic Booking.com connectivity.
- Financial management is operational, not formal accounting.
- Monetary calculations use precise decimal arithmetic.
- Administrator authenticator-based MFA is mandatory.
- OCR results require administrator verification before posting.
- Protect personal information and financial records.
- Maintain audit history for sensitive operations.
- Design for a maximum database recovery point of one hour.
- Public booking and customer registration are out of scope.

## Engineering rules

- Work in small, independently verifiable batches.
- Inspect existing code before modifying it.
- Follow established architectural conventions.
- Avoid unnecessary dependencies and overengineering.
- Do not introduce unapproved scope changes.
- Never commit credentials, tokens or real customer data.
- Never perform destructive database operations without approval.
- Apply database changes through versioned migrations.
- Test business rules and authorization boundaries.
- Never report a test as passed unless it was executed successfully.
- Explain failures and unresolved limitations clearly.

## UI and UX

- Create modern, human-centered, professional interfaces.
- Prioritize typography, hierarchy, accessibility and clarity.
- Maintain consistent design tokens across applications.
- Avoid unnecessary gradients, decorative badges and visual clutter.
- Avoid generic AI-generated dashboard aesthetics.
- Support desktop, tablet and mobile layouts.
- Public website must communicate premium hospitality.
- Administrative interfaces must prioritize operational efficiency.

## Git workflow

- Use meaningful conventional commit messages.
- Review diffs before committing.
- Do not commit unrelated changes.
- Keep documentation aligned with implementation.
- Do not push unverified changes.
- Record the results of each completed batch.

## Definition of done

- Requirements satisfied.
- Relevant automated tests executed successfully.
- No known critical security defects.
- Build and relevant quality checks successful.
- Documentation updated.
- Changes reviewed before commit.
