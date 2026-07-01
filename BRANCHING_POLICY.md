# Project Git Workflow & Development Policy

## 1. Branch Structure

### Main Branches

#### main

* Production branch.
* Represents the currently deployed application.
* Direct commits are strictly prohibited.
* Pull Requests to main are not allowed from developer branches.

#### develop

* Integration branch.
* All reviewed and approved changes are merged here first.
* Used for QA/UAT testing before production release.

---

## 2. Developer Working Branches

### Feature Development

Branch Naming Convention:

developerName/DDMMYYYY

Examples:

* bala/18062026
* santhosh/18062026

Rules:

* Create branch from develop.
* Perform all development in personal branch.
* Commit regularly with meaningful messages.
* Keep branch updated with latest develop changes.

---

## 3. Bug Fix Branches

Branch Naming Convention:

developerName/fix/DDMMYYYY

Examples:

* bala/fix/18062026
* santhosh/fix/18062026

Rules:

* Create branch from develop.
* Implement bug fix.
* Test locally.
* Raise Pull Request to develop.

---

## 4. Pull Request Rules

### Allowed

Developer Branch → Develop

Examples:

* bala/18062026 → develop
* bala/fix/18062026 → develop

### Not Allowed

Developer Branch → Main

Examples:

* bala/18062026 → main ❌
* bala/fix/18062026 → main ❌

---

## 5. Review Process

1. Developer completes work.
2. Developer raises PR to develop.
3. Reviewer reviews code.
4. Reviewer requests changes if needed.
5. After approval, reviewer merges into develop.
6. QA verifies changes.
7. Release build is prepared from develop.
8. Approved release is merged into main.

---

## 6. Production Release Process

Development Branch
↓
Code Review
↓
Develop
↓
QA Testing
↓
Release Build
↓
Main
↓
Production Deployment

---

## 7. Production Rules

* No direct commits to main.
* No force push to main.
* No self-approval of Pull Requests.
* Every PR must have at least one reviewer approval.
* Every deployment must have release notes.
* Every bug fix must have traceable commit history.
* All production deployments must be tagged.

Tag Format:
v1.0.0
v1.0.1
v1.1.0

---

## 8. Deployment Notes

Every deployment must record:

* Deployment Date
* Deployment Time
* Deployed By
* Source Branch
* Commit IDs
* Features Included
* Bug Fixes Included
* Pending Changes
* Rollback Version

---

## 9. Commit Message Standard

Feature:
feat: Added invoice export

Bug Fix:
fix: Corrected GST calculation

Enhancement:
enh: Improved dashboard loading

Refactor:
refactor: Optimized API calls

---

## 10. Responsibility

Developer:

* Write code
* Test code
* Raise PR

Reviewer:

* Review code
* Approve or reject PR

Release Owner:

* Create release build
* Deploy to production
* Maintain deployment records
