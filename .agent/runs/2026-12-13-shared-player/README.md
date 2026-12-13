# Shared player release handoff

[Play the arcade](https://luminarylabs.dev/nexus-arcade/) · [Rooftop](https://luminarylabs-dev.github.io/NexusArcade-VR/) · [Per-game checks](run.json) · [Kit](../../plugins/nexus-arcade-kit/references/shared-player.md)

The public registry was promoted in 3300546af02af06075d3af141ce8034d64e768ff. Website bd7606cc1d60e871d453bbe5cf7b2d078d7a7d63 and rooftop aac64caf29b8dd5424d92174019c9c4df5dbc89f use the NexusArcade module pinned in run.json. The previous registry ref was 01331915a94ada28098162b62de79b761dceaae4.

Chrome automation installed, opened, closed and reopened 100 website games. All 100 returned a canvas and exited on the desktop rooftop. Those checks establish launch coverage only. Two cabinets initially missed their start menus despite a ready canvas.

## Resume here

1. Check the [VR menu fix deployment](https://github.com/LuminaryLabs-Dev/NexusArcade-VR/actions/runs/49115130955) at 49d30f9f18250486f30bb4098e8fbaeb997265b9. Verify Soundstage scores and Salvage Workbench shows the rover after A or Enter. Both passed isolated cabinet tests. Check Game UI for titles with extra controls.
2. Confirm physical headset input, gameplay, upgrades and recovery per title. Keep device and independent production approval open until reviewed. No production approvals are claimed.
3. Seven packages use configured scenes, Arboria uses a reviewed session and 92 use reviewed JavaScript interfaces with game.nexus entries. Preserve existing gameplay. Continue engine conversions and replace per-game adapters with declared capabilities. Executable inventory changes require player approval and updated host pins.
4. Use the Nexus Arcade Kit for packaging. The older builder plugin remains available. Internal review guides are referenced by name when their URLs are private. Keep raw captures and local paths out of the registry.
