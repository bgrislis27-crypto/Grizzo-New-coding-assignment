# OrbitVR – Solar System Explorer

OrbitVR is a small educational solar system you can explore in a browser or with a VR headset. It uses [A-Frame](https://aframe.io/) and WebXR. There is no server, account, or database.

The visitor stands in one place and looks around. Planets orbit the Sun. Clicking a planet, or pointing a controller and pressing the trigger, opens its facts and pauses that planet’s orbit.

Sizes and distances are exaggerated so every planet is visible. The page says the model is not to scale.

## Project files

| File | What it does |
| --- | --- |
| `index.html` | Page, buttons, and the A-Frame scene |
| `css/style.css` | The flat-screen panels |
| `js/planets.js` | Planet facts, order, and display sizes |
| `js/textures.js` | Points each planet at its photograph |
| `js/scene.js` | Builds the 3D model, orbits, and VR panels |
| `js/quiz.js` | The five-question quiz |
| `js/main.js` | Connects the on-screen buttons to the scene |

## Run it on your computer

Web pages that use WebGL are happier on a local server than opened as a file.

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

- Drag to look around the stars.
- Click a planet or the Sun to open the information panel.
- Close the panel before picking another object, or click the selected one again.
- Pause orbits, change the speed, hide the name labels, or reset the model.
- Press **Esc** to close a panel and **Space** to pause or resume.

The **Enter VR** button is wired to WebXR. On a computer without a headset it can open a fullscreen view. A real headset session needs a secure page (HTTPS, or `localhost` on that same device).

## Open it on a Meta Quest

The Quest browser will not start VR from a normal `http://` address such as your computer’s LAN IP. Publish the site on HTTPS, then open that address in the Quest.

1. Put this project in a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the `main` branch and the `/ (root)` folder, then save.
5. Wait until the site is live. The address looks like `https://YOUR-NAME.github.io/YOUR-REPO/`.
6. On the Quest, open the **Browser** app and go to that address.
7. Press **Enter VR**.
8. Point either controller at a planet. The blue laser shows where you are aiming. Press the trigger to select it.
9. The information panel and the control panel float in front of you. You do not walk or fly through the scene.

You can also use GitHub Desktop or the GitHub website to upload the files. The site is only static files, so no build step is required.

## Controls inside the headset

- Look around with your head. The floor position does not move.
- Either hand works. The laser is the line coming out of the controller.
- **Pause orbits** stops every planet. The selected planet is already stopped while its card is open.
- **Slower** and **Faster** change the orbit speed.
- **Hide labels** turns the floating names on or off.
- **Reset** puts the planets back and closes the card.
- **Quiz** starts five questions. **Close** leaves the quiz.

## Notes for the class project

- The eight planets are in order: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.
- Saturn has rings. Uranus is tilted on its side.
- The Moon orbits Earth. A comet with a tail crosses the system, and an asteroid belt sits between Mars and Jupiter. Surprise selects a random object. Hide belt turns the rocks off.
- Planet photographs are in `assets/textures/`. They are [Solar System Scope](https://www.solarsystemscope.com/textures/) maps based on NASA imagery, shared under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Earth’s cloud picture was changed so the black background is transparent.
- Facts live in `js/planets.js` if you want to edit them.
- Display distances live in that same file (`distance` and `radius`). Those numbers are not real kilometers.
