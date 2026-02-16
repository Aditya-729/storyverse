# Contributing to StoryVerse

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/yourusername/storyverse.git`
3. Create a branch: `git checkout -b feature/your-feature-name`
4. Follow the [Setup Guide](SETUP.md) to get the project running locally

## Development Workflow

1. **Create a feature branch** from `main`
2. **Make your changes** following the code style guidelines
3. **Test your changes** locally
4. **Commit your changes** with clear commit messages
5. **Push to your fork** and create a pull request

## Code Style

- Use TypeScript for all new code
- Follow existing code patterns and structure
- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions focused and small

## Testing

- Write tests for new features
- Ensure existing tests pass: `npm test`
- Test integration scenarios: `npm run test:integration`

## Commit Messages

Use clear, descriptive commit messages:

```
feat: Add workspace member invitation
fix: Resolve storage upload timeout issue
docs: Update deployment guide
refactor: Simplify provider router logic
```

## Pull Request Process

1. **Update documentation** if needed
2. **Add tests** for new features
3. **Ensure all tests pass**
4. **Update CHANGELOG.md** (if applicable)
5. **Request review** from maintainers

## Areas for Contribution

### High Priority

- Additional AI provider integrations
- Performance optimizations
- Test coverage improvements
- Documentation improvements

### Feature Ideas

- Export formats (PDF, PowerPoint)
- Advanced video editing features
- Multi-language support
- Mobile app

## Questions?

Open an issue for:
- Bug reports
- Feature requests
- Questions about the codebase

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
