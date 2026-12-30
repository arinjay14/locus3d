# Locus 3D

A working prototype for LEXATRON India 2027. It reads the papers of a road accident, rebuilds the accident in 3D, and links each fact to Indian law.

Open it at https://locus3d.kernelbid.com

There are six cases. Case 1 comes from a real police file, with every name, place and date removed. Cases 2 to 6 are built from the facts of real Indian cases. You cannot add papers yet. Everything runs in your browser, and nothing is sent to a server.

The engine joins three parts: our own model of the crash and the hit, [Newton](https://developer.nvidia.com/newton-physics) for the falls, and the full body model of [OpenSim](https://opensim.stanford.edu/).

Use it only to prepare a case. It does not give legal advice, a medical opinion or evidence.

Sources, licences, methods and limits: `credits.html`.
