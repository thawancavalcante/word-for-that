# Going back

Every change on `main` goes to the live site. When one breaks something, there are two ways back:

- Open the pull request on GitHub and click "Revert". That makes a new pull request: merge it, and the live site changes when the checks and the deploy finish.
- To go back at once, run `npx wrangler rollback`. It asks for access to the Cloudflare account. Then revert the pull request too, or the next deploy brings the problem back.
