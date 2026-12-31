# Widgentic

Ask Claude to show data as a card, a table, a tree or a group of them, and it
appears as a widget in the conversation instead of a wall of text. Design your
own widgets and themes at [widgentic.dev](https://widgentic.dev), and Claude
can use those too.

This plugin adds one connector, the hosted Widgentic server at
`mcp.widgentic.dev`. It installs no program, script or skill.

## Add it

In Claude on the web or desktop, open **Plugins**, choose **Add > Add
marketplace**, enter `widgentic/widgentic`, and add **Widgentic**.

In Claude Code:

```text
/plugin install widgentic --marketplace widgentic/widgentic
```

## Connect it

1. Connect **widgentic** under **Connectors** on the plugin's page. In Claude
   Code, run `/mcp` and authenticate.
2. widgentic.dev opens. Sign in and choose the API key Claude will use, or
   create one. Claude gets that key's permissions and no more.
3. No account? Choose **Continue without an account**. You get the built-in
   widgets: card, table, tree and group. If you are already signed in to
   widgentic.dev, sign out first to see that choice.

On Team and Enterprise plans, an Owner adds the connector for the organization
before members can connect.

Then ask for something: *"Show these three plans as a table"* or *"Which
widgets do I have?"*

Claude's web and desktop apps draw the widget. Claude Code shows the result as
text.

## What data it sends

- **What Claude puts in a widget.** The data for a widget goes to
  `mcp.widgentic.dev`, which turns it into the widget and sends it back. The
  server does not save it.
- **Image addresses.** When the data links to images, the server downloads them
  so they can appear in the widget. Those sites see a request from the server.
- **Actions, only if you allow them.** A widget you designed can call an API
  that you chose. This works only with a key that has the `execute` permission.
  The server makes the call and sends what the action asks for.

Your account keeps the widgets, themes and settings you save at widgentic.dev,
and a record of each application you connect. Revoke the key there to
disconnect Claude.

## Help

Documentation: [docs.widgentic.dev](https://docs.widgentic.dev). Problems and
questions: [GitHub issues](https://github.com/widgentic/widgentic/issues).
