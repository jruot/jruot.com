# My personal website

Build the site from the repository root with Hugo Extended 0.158.0 or later.

```sh
hugo --source website --minify --panicOnWarning
```

Hugo writes the site to `website/public/`. Run `hugo server --source website` for a local preview. GitHub Actions runs the build command above on pushes and pull requests.

The project uses the [GNU GPL version 3](LICENSE). The [jruot theme](website/themes/jruot/LICENSE) uses the MIT license.
