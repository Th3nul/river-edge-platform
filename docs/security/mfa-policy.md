# Multi-factor authentication policy

## Status

Mandatory security requirement.
Implementation and verification pending.

## Applicability

All administrative accounts must use authenticator-based
multi-factor authentication.

The initial platform supports three administrators.

Password-only authentication must not provide access to
protected operational functionality.

## Factor selection

Use time-based one-time passwords through a supported
authenticator application.

Enrollment and verification remain managed through the
identity provider.

Avoid custom OTP generation or verification implementations.

## Enrollment requirements

- Require a verified enrollment session.
- Verify approved administrator eligibility before enrollment.
- Present enrollment information only to the authorized user.
- Require successful factor verification before activation.
- Clear temporary enrollment information when complete.
- Prevent enrollment data from entering application logs.
- Avoid persistent storage of enrollment QR images.
- Audit successful factor enrollment.

## Authentication assurance

Protected backend operations require verified MFA assurance.

Provider-issued assurance level must be validated using trusted
session and token information.

Application-controlled flags must not substitute for verified
authentication assurance.

## Challenge requirements

- Support six-digit authenticator codes when required by the provider.
- Allow accessible keyboard and paste interaction.
- Use provider-supported attempt limits.
- Return generic verification failures.
- Prevent duplicate submissions.
- Avoid retaining OTP values after submission.
- Require fresh authentication when session policy requires it.

## Restricted states

Before successful MFA verification, users may access only
the minimum operations required for approved authentication,
enrollment and recovery.

The following must remain inaccessible:

- Guest records.
- Reservation details.
- Financial records.
- Payment history.
- Invoice generation.
- Document downloads.
- Administrative security settings unrelated to enrollment.
- Operational synchronization.

## Factor replacement

Factor replacement requires verified recent authentication
and an approved replacement process.

Notify the account owner of relevant security changes.

Record security metadata without storing factor secrets.

## Lost authenticator recovery

Recovery requires a controlled identity-verification process.

Password reset alone must not remove the mandatory MFA
requirement.

Revoke affected sessions and require fresh enrollment after
approved recovery.

Emergency recovery must be documented and tested before
production activation.

## Prohibited practices

- Shared administrator accounts.
- Shared authenticator enrollment secrets.
- Hardcoded verification codes.
- Development bypasses in production.
- Client-only MFA enforcement.
- Logging verification codes.
- Uncontrolled factor removal.
