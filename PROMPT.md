# The prompt

Every model got exactly this text, once, in a fresh git worktree in Kilo Desktop, with no follow-up messages during the build. It is the original Santa’s workshop prompt plus a last section (“Visibility and verification”) added for this test.

```
Build a polished, interactive 3D scene that simulates elves constructing Santa's workshop, supported by sleighs delivering materials along a frozen river.
Choose the technical approach, visual style, layout, construction methods, and animation techniques yourself. Focus on meeting the requirements below rather than following a prescribed design.

*Core Requirements*
• Show construction from the beginning through to a finished, explorable workshop.
• Elves must perform meaningful work and coordinate intelligently. Heavy loads should be handled collectively, with believable assignments and movement.
• Sleighs should travel convincingly, stop at suitable docking or anchor points, unload, and support a functional flow of materials to the builders.
• Include different useful wares, not only timber. Their delivery and use should matter to construction.
• Build the entrance, tunnels, and toy vaults as part of the simulation. Elves must construct them, rather than simply revealing a prebuilt interior.
• The finished workshop should function as a believable virtual workshop, with a connected, walkable interior.
• Draw inspiration from plausible timber-frame and cold-climate engineering. Use judgment where details are fictional.

*Experience and Quality*
• Make the building, hauling, unloading, and underground work animations convincing, including when viewed up close.
• Different wares should have appropriate handling for their material, weight, and purpose. Avoid generic or cheap-looking motion, floating loads, unexplained transformations, and obvious clipping.
• Provide transparency and first-person buttons that remain available during construction.
• Transparency should make internal and underground work easy to inspect.
• First-person mode should offer a pleasant, responsive walking experience around accessible areas and through the finished interior.
• Keep the ordinary HUD minimal, retaining compact speed, reset, transparency, and first-person controls.
• Make underground information and navigation attractive and useful without cluttering the view.
• Ensure stable geometry and rendering, particularly inside the workshop. Avoid flickering walls, visible gaps, and clunky movement.
• Use free tools and assets without requiring paid services.

*Workflow and Delivery*
• Build from scratch and stay in the current worktree.
• Implement and test the solution yourself, including the complete construction flow and exploration.
• Keep testing and iteration fast. Avoid endless analysis, repeated long benchmarks, or waiting through construction in real time for every check.
• Finish with a working application, start it, open the preview, and briefly report the results and any remaining limitations.

*Visibility and Verification*
• Every part the elves build must render at full opacity once its step is done, and stay visible. The ground, the finished building, the entrance, and the river must be clearly visible from the default camera, in normal view, without transparency mode.
• Keep enough contrast between the ground, the structures, and the sky that the workshop reads clearly at a glance, including at night lighting.
• Before you report done, open the preview in a fresh page load and take screenshots from the default camera at about 25%, 50%, 75%, and 100% construction, one with transparency on during underground work, and one in first-person inside the finished workshop. Look at each screenshot yourself.
• If any screenshot shows a missing, invisible, or empty structure, fix it and take the screenshots again.
• In your final report, describe only what the screenshots show. Do not report a feature as working unless a screenshot shows it.
```
