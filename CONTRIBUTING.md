# 🤝 Contributing to QuranPulse

Thank you for your interest in contributing to QuranPulse! This document provides guidelines and information for contributors.

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [How Can I Contribute?](#how-can-i-contribute)
4. [Development Setup](#development-setup)
5. [Coding Standards](#coding-standards)
6. [Commit Guidelines](#commit-guidelines)
7. [Pull Request Process](#pull-request-process)
8. [Security Best Practices](#security-best-practices)

---

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inspiring community for all. Please be respectful and considerate of others when contributing.

### Our Standards

**Positive behaviors include:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints and experiences
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behaviors include:**
- Trolling, insulting/derogatory comments, and personal or political attacks
- Public or private harassment
- Publishing others' private information without explicit permission
- Other conduct which could reasonably be considered inappropriate

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Git
- Code editor (VS Code recommended)
- Basic knowledge of React, Next.js, and TypeScript

### First Contribution

1. Fork the repository
2. Clone your fork locally
3. Create a branch for your work
4. Make your changes
5. Test thoroughly
6. Submit a pull request

---

## How Can I Contribute?

### 🐛 Reporting Bugs

Before creating bug reports, please check existing issues. When you create a bug report, include:

- **Clear title** and description
- **Steps to reproduce** the behavior
- **Expected behavior** vs actual behavior
- **Screenshots** (if applicable)
- **Environment details** (OS, browser, Node version)
- **Possible solution** (if you have ideas)

**Example**:
```markdown
**Bug**: API returns 500 error when searching with Arabic text

**Steps to Reproduce**:
1. Go to /quran/search
2. Enter Arabic text: "بسم الله"
3. Click search

**Expected**: Results displayed
**Actual**: 500 error in console

**Environment**:
- OS: Windows 11
- Browser: Chrome 120
- Node: 18.17.0
```

### 💡 Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When suggesting an enhancement:

- **Use a clear and descriptive title**
- **Provide detailed description** of the enhancement
- **Explain why this would be useful**
- **Include examples** or mockups if applicable

### 🔧 Code Contributions

We welcome code contributions for:

- **Bug fixes**
- **New features** (discuss via issue first)
- **Performance improvements**
- **Documentation updates**
- **Test coverage improvements**
- **Security enhancements**

---

## Development Setup

### 1. Fork and Clone

```bash
# Fork on GitHub, then clone your fork
git clone https://github.com/YOUR_USERNAME/quranpulse.git
cd quranpulse
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Environment Setup

```bash
# Copy example env file
cp .env.example .env.local

# Edit .env.local with your values
# Required:
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
# - OPENAI_API_KEY (for AI features)
# - UPSTASH_REDIS_REST_URL (for distributed rate limiting)
# - UPSTASH_REDIS_REST_TOKEN
```

### 4. Run Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Visit `http://localhost:3000`

### 5. Run Tests

```bash
npm run test
# or
yarn test
```

### 6. Build for Production

```bash
npm run build
npm start
```

---

## Coding Standards

### TypeScript

- **Strict mode enabled** — no `any` unless absolutely necessary
- **Use type definitions** for all API responses
- **Prefer interfaces** over types for object shapes
- **Document complex types** with JSDoc comments

**Example**:
```typescript
interface QuranSurah {
  number: number
  name: string
  englishName: string
  malayName: string
  numberOfAyahs: number
  revelationType: 'Meccan' | 'Medinan'
}
```

### React/Next.js

- **Use functional components** with hooks
- **Follow React best practices** (see React docs)
- **Optimize performance** (memo, useMemo, useCallback)
- **Handle errors gracefully** (error boundaries)
- **Use TypeScript** for all components

### API Routes

- **Validate all inputs** (type, range, format)
- **Return consistent error formats**
- **Use rate limiting** on all endpoints
- **Log errors** server-side only
- **Never expose sensitive data** in responses

**Example**:
```typescript
export async function GET(request: NextRequest) {
  const rateLimit = getRateLimitResponse(request, 60, 60000)
  if (rateLimit) return rateLimit

  try {
    const { searchParams } = request.nextUrl
    const number = parseInt(searchParams.get('number') || '1', 10)
    
    if (isNaN(number) || number < 1 || number > 114) {
      return NextResponse.json(
        { success: false, error: 'Nombor surah mestilah antara 1 hingga 114' },
        { status: 400 }
      )
    }
    
    const data = await quranService.getSurah(number)
    return NextResponse.json({ success: true, data })
  } catch (error) {
    logger.error('quran:surah:error', error)
    return NextResponse.json(
      { success: false, error: 'Ralat pelayan dalaman' },
      { status: 500 }
    )
  }
}
```

### Styling

- **Use Tailwind CSS** (if applicable)
- **Follow existing design patterns**
- **Ensure responsive design**
- **Test on multiple screen sizes**
- **Maintain accessibility** (WCAG 2.1 AA)

### Error Messages

- **Use Bahasa Melayu** for user-facing errors
- **Be descriptive but not technical**
- **Never expose internal details**
- **Provide actionable guidance**

**Good**:
```typescript
{ error: 'Nombor surah mestilah antara 1 hingga 114' }
```

**Bad**:
```typescript
{ error: 'Invalid input: number 999 out of range [1, 114]' }
```

---

## Commit Guidelines

### Commit Message Format

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, semicolons, etc.)
- `refactor`: Code restructuring
- `perf`: Performance improvement
- `test`: Adding tests
- `chore`: Maintenance tasks
- `security`: Security fixes

**Examples**:
```bash
feat(api): add halal certification endpoint

Add GET /api/jakim/halal endpoint for checking halal status.
Includes rate limiting and input validation.

Closes #123
```

```bash
fix(rate-limit): prevent IP spoofing in rate limiter

Changed extractClientIp to use last IP in x-forwarded-for chain
instead of first IP, which can be spoofed by attackers.

Fixes #456
```

### Commit Best Practices

- **One logical change per commit**
- **Write clear, descriptive messages**
- **Reference issues** when applicable
- **Keep commits atomic** (build should pass)
- **Don't mix** formatting and logic changes

---

## Pull Request Process

### Before Submitting

1. **Update from main branch**:
```bash
git fetch origin
git rebase origin/main
```

2. **Run tests**:
```bash
npm run test
npm run lint
npm run build
```

3. **Check code quality**:
```bash
npm run lint
npm run type-check
```

4. **Update documentation** if needed

### Submitting PR

1. **Push to your fork**:
```bash
git push origin feature/your-feature-name
```

2. **Create PR on GitHub** with:
   - **Clear title** (follow commit format)
   - **Detailed description** of changes
   - **Link to related issues**
   - **Screenshots** (if UI changes)
   - **Testing notes**

3. **PR Template**:
```markdown
## Description
Brief description of changes

## Related Issues
Fixes #(issue number)

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How has this been tested?

## Screenshots (if applicable)

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings
- [ ] Tests added/updated
- [ ] All tests pass
```

### Review Process

1. **Automated checks** must pass (CI/CD)
2. **Code review** by maintainer(s)
3. **Address feedback** promptly
4. **Keep PR updated** with main branch
5. **Squash commits** if requested

### After Merge

- **Delete your branch** (local and remote)
- **Update your fork** with main
- **Celebrate!** 🎉

---

## Security Best Practices

### Reporting Security Vulnerabilities

**DO NOT** open public issues for security vulnerabilities.

Email: security@quranpulse.gangniaga.my

Include:
- Description of vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if known)

### Security Guidelines for Contributors

1. **Never commit secrets** (API keys, passwords, tokens)
2. **Use environment variables** for sensitive config
3. **Validate all inputs** (type, range, format)
4. **Sanitize outputs** (prevent XSS)
5. **Use parameterized queries** (prevent SQL injection)
6. **Implement rate limiting** on new endpoints
7. **Follow OWASP guidelines**
8. **Review SECURITY.md** for project-specific requirements

### Security Checklist

Before submitting PR, verify:
- [ ] No hardcoded secrets
- [ ] Input validation implemented
- [ ] Rate limiting added (if new endpoint)
- [ ] Error messages don't leak internals
- [ ] HTTPS enforced (no HTTP URLs)
- [ ] Dependencies updated (no known vulnerabilities)

---

## Questions?

Feel free to:
- Open an issue for questions
- Email: support@quranpulse.gangniaga.my
- Join our community Discord (if available)

---

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project website (if applicable)

Thank you for contributing to QuranPulse! 🙏

---

**Document Version**: 1.0  
**Last Updated**: 31 December 2026

