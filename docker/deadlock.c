#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* The server reads this variable straight from the source file in the image. */
const char *message = "Deadlock hero picker";

/* Deadlock (Valve) hero roster, autumn 2026. Add new heroes here. */
static const char *heroes[] = {
    "Abrams",      "Apollo",     "Baba",       "Bebop",      "Billy",
    "Calico",      "Celeste",    "Deadman Danny", "Drifter", "Dynamo",
    "Graves",      "Grey Talon", "Haze",       "Holliday",   "Infernus",
    "Ivy",         "Kelvin",     "Lady Geist", "Lash",       "McGinnis",
    "Mina",        "Mirage",     "Mo & Krill", "Paige",      "Paradox",
    "Pocket",      "Rat King",   "Rem",        "Seven",      "Shiv",
    "Silver",      "Sinclair",   "Solomon",    "The Doorman", "Venator",
    "Victor",      "Vindicta",   "Viscous",    "Vyper",      "Warden",
    "Wraith",      "Yamato",
};

#define HERO_COUNT (sizeof(heroes) / sizeof(heroes[0]))
#define TEAM_SIZE 6 /* Deadlock is 6v6 */

int main(void) {
    /* Seed with nanoseconds so quick repeated runs still differ. */
    srand(time(NULL));

    int x = rand() % 38;

    printf("%s\n", heroes[x]);

    return 0;
}
