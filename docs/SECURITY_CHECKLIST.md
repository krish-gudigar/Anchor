# 🔒 ANCHOR - Security & Deployment Checklist

## Pre-Deployment Security Audit

### Backend Security

#### Authentication & Authorization
- [x] JWT tokens have expiration (7 days)
- [ ] Refresh token mechanism implemented
- [x] Password hashing using bcrypt with ≥10 rounds
- [ ] Password strength validation enforced
- [x] Session invalidation on logout
- [x] Role-based access control (RBAC) implemented
- [x] User permissions verified on every protected route
- [ ] Two-factor authentication available (optional)

#### API Security
- [ ] HTTPS/TLS enforced on all endpoints
- [x] CORS properly configured (specific origins only)
- [ ] CSRF tokens implemented
- [x] Rate limiting per IP and per user
- [x] Request validation with Joi
- [x] Input sanitization to prevent XSS
- [x] SQL injection prevention via parameterized queries
- [ ] Path traversal prevention for file uploads

#### Data Protection
- [ ] Sensitive data encrypted at rest
- [ ] PII masked in logs
- [ ] Database backups encrypted
- [ ] Database connections use SSL/TLS

#### File Upload Security
- [x] File size limits enforced (10MB)
- [ ] File type whitelisting implemented
- [ ] Virus scanning enabled
- [x] Unique filenames generated

#### Error Handling & Logging
- [x] Generic error messages to users (in production)
- [x] Detailed error logging server-side
- [x] Stack traces never exposed in production
- [x] Structured logging implemented (Morgan)

#### Security Headers
- [x] Helmet.js configured
- [x] X-Content-Type-Options: nosniff
- [x] X-Frame-Options: DENY
- [x] Strict-Transport-Security (HSTS)

#### Environment & Configuration
- [x] All secrets in environment variables
- [x] .env files excluded from git
- [x] Environment variable validation on startup
- [ ] Different secrets for dev/staging/production
- [x] JWT_SECRET enforced in production

#### Dependency Management
- [ ] npm packages up to date
- [x] Security vulnerabilities scanned (npm audit in CI)
- [ ] Snyk configured
- [x] Package-lock.json committed to git

---

### Deployment & Infrastructure

#### Container Security (Docker)
- [x] Multi-stage builds used
- [x] Non-root user in container
- [x] Health checks implemented
- [ ] Resource limits set
- [x] No secrets baked into images

#### CI/CD Security
- [ ] Code review required before merge
- [ ] Branch protection rules enabled
- [x] Automated tests run on all PRs
- [x] Security scanning in pipeline
- [ ] Automated rollback capability

---

### Monitoring Targets
```
- API response time: target <200ms p95
- Error rate: target <0.1%
- CPU usage: alert if >80%
- Memory usage: alert if >85%
- Failed login attempts: alert if >5/minute
- HTTP 5xx errors: alert immediately
```

---

### Secrets Rotation Schedule
| Secret | Rotation |
|--------|----------|
| API Keys | Every 90 days |
| Database Passwords | Every 180 days |
| JWT Secret | Every 1 year |
| SSL Certificates | Before expiration |

---

**Status**: In Progress | **Version**: 2.0.0 | **Last Updated**: April 2026
