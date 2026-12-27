"""Builds full guide entries from short specs. Lessons follow the same pattern as the existing generic entries."""
import json, sys, glob, importlib.util
TAX = {"bird": ("Chordata","Aves (birds)"), "mammal": ("Chordata","Mammalia (mammals)"), "reptile": ("Chordata","Reptilia (reptiles)"),
       "amphibian": ("Chordata","Amphibia (amphibians)"), "fish": ("Chordata","Actinopterygii (ray-finned fishes)"),
       "insect": ("Arthropoda","Insecta (insects)"), "spider": ("Arthropoda","Arachnida (spiders and relatives)")}
GROUP = {"bird":"Bird","mammal":"Mammal","reptile":"Reptile","amphibian":"Amphibian","fish":"Fish","insect":"Insect","spider":"Arachnid"}
SOC = {"bird":["ebird","feederwatch","gbbc","inat"], "reptile":["herpmapper","inat"], "amphibian":["herpmapper","frogwatch","inat"],
       "mammal":["inat"], "insect":["inat"], "spider":["inat"], "fish":["inat"]}
TIPS = {"bird":["Note the date, time, place and how many you saw.","Listen as well as look: many birds are first found by their calls.","A photo from any angle helps, even a blurry one."],
        "reptile":["Note the date, time and exact place, and photograph it from a safe distance.","Never pick up a snake or lizard you cannot name."],
        "amphibian":["Note the date, time and place. Calls at night count as a sighting.","Wet your hands before touching a frog, or better, don't touch it."],
        "mammal":["Note the date, time and place, and how many.","Tracks, scat and chewed plants count too: photograph them with something for scale."],
        "insect":["Note the date, place and the plant it was on.","A sharp photo from above and from the side helps others name it."],
        "spider":["Note the date, place and where the web or burrow was.","Photograph from a safe distance; don't touch."],
        "fish":["Note the date, the water body and the size.","A photo of the side of the fish helps others name it."]}
def lessons(name, cat):
    return [
     {"grade":"K","quarter":2,"code":"K-LS1-1","discipline":"Life science","activity":f"Look at a photo of the {name}. Draw what it eats and where it finds water and shelter."},
     {"grade":"3","quarter":3,"code":"3-LS4-3","discipline":"Life science","activity":f"List three things about where the {name} lives that help it survive there. What would happen if that place changed?"},
     {"grade":"4","quarter":3,"code":"4-LS1-1","discipline":"Life science","activity":f"Pick one body part of the {name} from its field marks. Explain in your own words how it helps the animal eat, move or stay safe."},
     {"grade":"7","quarter":3,"code":"MS-LS2-2","discipline":"Ecology","activity":f"Draw a food web with the {name} in it: what it eats and what eats it. Mark which links are predation, competition or helping."}]
def build(s):
    cat=s["cat"]; phylum,cls=TAX[cat]
    origin = "invasive" if s.get("invasive") and not s.get("native") else "introduced" if s.get("introduced") and not s.get("native") else "native"
    rng={k:s[k].split() for k in ("native","introduced","invasive") if s.get(k)}
    if s.get("note"): rng["note"]=s["note"]
    genus=s["sci"].split()[0]
    a={"id":s["id"],"common":s["name"],"scientific":s["sci"],"category":cat,"aliases":s.get("aka",[]),"origin":origin,
       "lessons":lessons(s["name"],cat),
       "report":{"tips":TIPS[cat],"societies":s.get("soc",SOC[cat]),"rules":s["rules"]},
       "sections":{"idr":{"family":s["family"],"otherNames":s.get("aka",[]),"traits":{"group":GROUP[cat]+(" · "+s["group"] if s.get("group") else ""),
            "size":s["size"],"lifespan":s["life"],"diet":s["diet"],"nativeRange":s["range"],"status":s["status"]}},
         "spot":{"fieldMarks":s["marks"],"voice":s["voice"],"signs":s["signs"],"habitat":s["habitat"],"when":s.get("when"),"months":s["months"],
            "similar":[{"name":n,"how":h} for n,h in s.get("similar",[])],"etiquette":s["etiquette"],"behavior":s["behavior"]},
         "learn":{"adaptations":[{"title":t,"text":x} for t,x in s["adapt"]],"history":{"overview":s["history"]},
            "lifeCycle":[{"stage":t,"text":x} for t,x in s["cycle"]],"ecology":s["ecology"],
            "sources":[{"title":t,"publisher":p,"url":u} for t,p,u in s["sources"]]}},
       "key":{"where":s["where"],"size":s["sz"]},
       "taxonomy":{"kingdom":"Animalia","phylum":phylum,"class":cls,"order":s["order"],"family":s["family"].split(" · ")[0],"genus":genus,"species":s["sci"]},
       "range":rng}
    if s.get("people"): a["sections"]["learn"]["people"]=s["people"]
    if a["sections"]["spot"]["when"] is None: del a["sections"]["spot"]["when"]
    return a
def load_all():
    out=[]
    for f in sorted(glob.glob('/home/user/scratch/new/batch*.py')):
        spec=importlib.util.spec_from_file_location(f,f); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        out+= [build(s) for s in m.A]
    return out
if __name__=="__main__":
    xs=load_all(); print(len(xs),"built"); 
    for x in xs: assert len(x["sections"]["spot"]["months"])==12, x["id"]
