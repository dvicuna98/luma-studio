import {
  IslandObject$valueOf30obked8qhk27 as IslandObject$valueOf,
  IslandObject$PACK$getInstancex2lnm9vj8709 as IslandObject$PACK$getInstance,
  IslandBoard1akl2rul8f69v as IslandBoard,
  IslandCell3brpn4rlbgyyf as IslandCell,
  IslandGhost3lm62mo9xwawv as IslandGhost,
  IslandAction$MOVE$getInstanceq81qx9umzvtk as IslandAction$MOVE$getInstance,
  IslandAction$TURN$getInstancenbrm7mrst3jc as IslandAction$TURN$getInstance,
  IslandAction$STORE$getInstance1wc6idxoyvchl as IslandAction$STORE$getInstance,
  IslandGround$MEADOW$getInstance3t1i787qof3gx as IslandGround$MEADOW$getInstance,
  IslandGround$SNOW$getInstance2u2b1vgbglkzb as IslandGround$SNOW$getInstance,
  IslandDress1yorocfpi6bg2 as IslandDress,
  PackColour104p49tv3kr8u as PackColour,
  PackDrawingpahm3hpwrykh as PackDrawing,
  PackArtk9bmhl4s60nx as PackArt,
  PovSpothwioqb3npidp as PovSpot,
  PovRecipe$Companion$getInstance607o9x9ktjhc as PovRecipe$Companion$getInstance,
  PovMoonStyle$VIOLET$getInstance9z1sddzjs283 as PovMoonStyle$VIOLET$getInstance,
  PovMoonStyle$SILVER$getInstance19whk2t6tfr0p as PovMoonStyle$SILVER$getInstance,
  PovMoonStyle$AMBER$getInstancejl2dxvbh4qud as PovMoonStyle$AMBER$getInstance,
  PovMoon3o5hp8082i1o7 as PovMoon,
  PovRecipee1uguf0yg7nk as PovRecipe,
  IslandPackArt$getInstance1xc4ez8srfue7 as IslandPackArt$getInstance,
  packPixelsToArgb2bu7w3gr0wxmi as packPixelsToArgb,
  ActorCue$ALWAYS$getInstance2v0o8cnzoa6xk as ActorCue$ALWAYS$getInstance,
  ActorCue$DAY$getInstancehq7ou8uys2v6 as ActorCue$DAY$getInstance,
  ActorCue$NIGHT$getInstance1klxnrxhzgrv as ActorCue$NIGHT$getInstance,
  ActorCue$RAIN$getInstance3akownsg335cs as ActorCue$RAIN$getInstance,
  ActorCue$MUSIC$getInstanceh0qhfzn9svuo as ActorCue$MUSIC$getInstance,
  ActorCue$CHARGING$getInstance197w0cfxqslmk as ActorCue$CHARGING$getInstance,
  ActorCue$LOW_BATTERY$getInstance1i3q4738soaev as ActorCue$LOW_BATTERY$getInstance,
  SceneActor2mbigvilfp7p0 as SceneActor,
  SceneLamp1ufni21lri96y as SceneLamp,
  SceneRecipe3861tbt2clhly as SceneRecipe,
  SceneWeather$CLEAR$getInstance229w08ve3sza6 as SceneWeather$CLEAR$getInstance,
  SceneWeather$CLOUDY$getInstancee8uz9o9xp37s as SceneWeather$CLOUDY$getInstance,
  SceneWeather$RAIN$getInstance10cgab5t1ghqn as SceneWeather$RAIN$getInstance,
  SceneWeather$SNOW$getInstance2xd96dgivg313 as SceneWeather$SNOW$getInstance,
  DayRoutine$SLEEP$getInstance1kkgzy8p3nu3f as DayRoutine$SLEEP$getInstance,
  DayRoutine$COFFEE$getInstanceiasmsnu0p8zq as DayRoutine$COFFEE$getInstance,
  DayRoutine$WORK$getInstance2d5xkrn4dx36z as DayRoutine$WORK$getInstance,
  DayRoutine$WANDER$getInstance2azalzdspt0cw as DayRoutine$WANDER$getInstance,
  DayRoutine$WINE$getInstance2x1unjtwh73dx as DayRoutine$WINE$getInstance,
  SceneMoment303mutmrd0gt0 as SceneMoment,
} from './luma-launcher-engine-core.mjs';
import {
  IslandItem$FromPack1olujlc2lt80c as IslandItem$FromPack,
  IslandSpot$WHOLE$getInstance3qwijqcmx90x0 as IslandSpot$WHOLE$getInstance,
  IslandSpot$Companion$getInstance31czdko2giq4l as IslandSpot$Companion$getInstance,
  IslandPosition3jngfbw3dqytk as IslandPosition,
  IslandFootprint$HALF$getInstance2ptsx6vzms8cq as IslandFootprint$HALF$getInstance,
  IslandTool$Place2lshp73p79hys as IslandTool$Place,
  IslandItemKind$CROP$getInstance2kt9jd6ihdk8 as IslandItemKind$CROP$getInstance,
  IslandTilegtmxheusz9ym as IslandTile,
  IslandTool$Hand$instanceh75g5poictpy as IslandTool$Hand$instance,
  IslandItemKind$BUILDING$getInstance1x2moik9aonxp as IslandItemKind$BUILDING$getInstance,
  IslandTool$Move$instanceybzknbyc3xzu as IslandTool$Move$instance,
  IslandState2sw85b6iansji as IslandState,
  IslandItem$Companion$getInstancea906mpmr50g5 as IslandItem$Companion$getInstance,
  IslandPackItems$getInstance3kv3vh3rhkk04 as IslandPackItems$getInstance,
  IslandItemKind$DECORATION$getInstanceil0vp27wmxvw as IslandItemKind$DECORATION$getInstance,
  IslandItemKind$ANIMAL$getInstance2cwcdy62344fy as IslandItemKind$ANIMAL$getInstance,
  IslandItemKind$TREE$getInstance3u9ka7taouhsh as IslandItemKind$TREE$getInstance,
  IslandLook$SNOW$getInstance34iidgfzb04b1 as IslandLook$SNOW$getInstance,
  PackLookBase$SNOW$getInstance1q9izd5b90qqf as PackLookBase$SNOW$getInstance,
  inLanguageya5c5a32re5b as inLanguage,
  DayLife$instance3iz7y5cxifrfq as DayLife$instance,
} from './luma-launcher-core-domain.mjs';
import {
  removePrefix279df90bhrqqg as removePrefix,
  emptyList1g2z5xcrvp2zy as emptyList,
  plus20p0vtfmu0596 as plus,
  Unit$instance3kz1zqli6gr1r as Unit$instance,
  sortedWith2csnbbb21k0lg as sortedWith,
  Long2qws0ah9gnpki as Long,
  protoOf180f3jzyo7rfj as protoOf,
  equals2au1ep9vhcato as equals,
  FunctionAdapter3lcrrz3moet5b as FunctionAdapter,
  isInterface3d6p8outrmvmk as isInterface,
  Comparator2b3maoeh98xtg as Comparator,
  hashCodeq5arwsb9dgti as hashCode,
  initMetadataForClassbxx6q50dy2s7 as initMetadataForClass,
  VOID3gxj6tk5isa35 as VOID,
  compareValues1n2ayl87ihzfk as compareValues,
  initMetadataForInterface1egvbzx539z91 as initMetadataForInterface,
  toString30pk9tzaqopn as toString,
  getBooleanHashCode1bbj3u6b3v0a7 as getBooleanHashCode,
  THROW_CCE2g6jy02ryeudk as THROW_CCE,
  KtMap140uvy3s5zad8 as KtMap,
  until1jbpn0z3f8lbg as until,
  collectionSizeOrDefault36dulx8yinfqm as collectionSizeOrDefault,
  ArrayList$ArrayList_init_$Create$a978fvbbts3d as ArrayList$ArrayList_init_$Create$,
  first58ocm7j58k3q as first,
  throwNoWhenBranchMatchedExceptionenz4uulbgji as throwNoWhenBranchMatchedException,
  listOfNotNull2woi2boe01ub4 as listOfNotNull,
  constructCallableReference23y65rf941mch as constructCallableReference,
  ensureNotNull1e947j3ixpazm as ensureNotNull,
  staticInitializationFailureWithClassName361v7ih158jx0 as staticInitializationFailureWithClassName,
  staticInitializationFailure3bt9sgdbkogwk as staticInitializationFailure,
  Enum3alwj03lh1n41 as Enum,
  setOf45ia9pnfhe90 as setOf,
  plus310ted5e4i90h as plus_0,
  compareBy2697bq0ffft96 as compareBy,
  initMetadataForObject1cxne3s9w65el as initMetadataForObject,
  toString1pkumu07cwy4m as toString_0,
  getStringHashCode26igk1bx568vk as getStringHashCode,
  ArrayList$ArrayList_init_$Create$2xrifdqz5xirg as ArrayList$ArrayList_init_$Create$_0,
  addAll1k27qatfgp3k5 as addAll,
  initMetadataForCompanion1wyw17z38v6ac as initMetadataForCompanion,
  startsWith26w8qjqapeeq6 as startsWith,
  CoroutineImpl2sn3kjnwmfr10 as CoroutineImpl,
  Char$__init__impl__fq95zlrzocepzq3zgi as Char$__init__impl__fq95zl,
  substringBeforeLastqh7oeuvefdek as substringBeforeLast,
  get_COROUTINE_SUSPENDED3ujt3p13qm4iy as get_COROUTINE_SUSPENDED,
  initMetadataForCoroutine1i7lbatuf5bnt as initMetadataForCoroutine,
  coerceIn10f36k81le1mm as coerceIn,
  toSet2orjxp16sotqu as toSet,
  emptySetcxexqki71qfa as emptySet,
} from './kotlin-kotlin-stdlib.mjs';
//region block: imports
var imul = Math.imul;
//endregion
//region block: pre-declaration
initMetadataForClass(sam$kotlin_Comparator$0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
function tap$default(position, pickOnly, flipped, $super) {
  pickOnly = pickOnly === VOID ? false : pickOnly;
  flipped = flipped === VOID ? false : flipped;
  var tmp;
  if ($super === VOID) {
    this.s21(position, pickOnly, flipped);
    tmp = Unit$instance;
  } else {
    tmp = $super.s21.call(this, position, pickOnly, flipped);
  }
  return tmp;
}
function move$default(from, to, turned, $super) {
  turned = turned === VOID ? false : turned;
  var tmp;
  if ($super === VOID) {
    this.u21(from, to, turned);
    tmp = Unit$instance;
  } else {
    tmp = $super.u21.call(this, from, to, turned);
  }
  return tmp;
}
function showPlacing(placing) {
}
function showCarrying(carrying) {
}
initMetadataForInterface(IslandPlay$Host, 'Host');
initMetadataForClass(IslandPlay$Placement, 'Placement');
initMetadataForClass(IslandPlay$sam$kotlin_Comparator$0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
initMetadataForClass(IslandPlay, 'IslandPlay');
initMetadataForClass(IslandShop$Shelf, 'Shelf', VOID, Enum);
initMetadataForObject(IslandShop, 'IslandShop');
initMetadataForClass(LookChoice$Own, 'Own');
initMetadataForClass(LookChoice$FromPack, 'FromPack');
initMetadataForCompanion(LookChoice$Companion);
initMetadataForCoroutine($recipeCOROUTINE$, CoroutineImpl);
initMetadataForCoroutine($sceneRecipeCOROUTINE$, CoroutineImpl);
initMetadataForObject(SceneFraming, 'SceneFraming');
//endregion
function toObject(_this__u8e3s4) {
  var tmp;
  if (_this__u8e3s4 instanceof IslandItem$FromPack) {
    tmp = IslandObject$PACK$getInstance();
  } else {
    tmp = IslandObject$valueOf(_this__u8e3s4.n1s_1);
  }
  return tmp;
}
function get_packKey(_this__u8e3s4) {
  var tmp;
  if (_this__u8e3s4 instanceof IslandItem$FromPack) {
    tmp = removePrefix(_this__u8e3s4.n1s_1, 'pack:');
  } else {
    tmp = null;
  }
  return tmp;
}
function toBoard(_this__u8e3s4) {
  // Inline function 'kotlin.arrayOfNulls' call
  var size = imul(_this__u8e3s4.t1r_1, _this__u8e3s4.t1r_1);
  var cells = Array(size);
  // Inline function 'kotlin.arrayOfNulls' call
  var size_0 = imul(_this__u8e3s4.t1r_1, _this__u8e3s4.t1r_1);
  var smalls = Array(size_0);
  // Inline function 'kotlin.collections.iterator' call
  var _iterator__ex2g4s = _this__u8e3s4.x1r_1.x1().i();
  $l$loop: while (_iterator__ex2g4s.j()) {
    var _destruct__k2r9zo = _iterator__ex2g4s.k();
    // Inline function 'kotlin.collections.component1' call
    var position = _destruct__k2r9zo.q1();
    // Inline function 'kotlin.collections.component2' call
    var tile = _destruct__k2r9zo.r1();
    if (position.e1s_1 >= _this__u8e3s4.t1r_1 || position.f1s_1 >= _this__u8e3s4.t1r_1 || !tile.f1u_1.s1v())
      continue $l$loop;
    var at = imul(position.f1s_1, _this__u8e3s4.t1r_1) + position.e1s_1 | 0;
    var cell = toCell(tile, position.g1s_1);
    if (position.g1s_1.equals(IslandSpot$WHOLE$getInstance())) {
      cells[at] = cell;
    } else {
      // Inline function 'kotlin.collections.orEmpty' call
      var tmp0_elvis_lhs = smalls[at];
      var tmp$ret$5 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
      smalls[at] = plus(tmp$ret$5, cell);
    }
  }
  var inductionVariable = 0;
  var last = smalls.length - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp0_safe_receiver = smalls[i];
      var tmp;
      if (tmp0_safe_receiver == null) {
        tmp = null;
      } else {
        // Inline function 'kotlin.collections.sortedBy' call
        // Inline function 'kotlin.comparisons.compareBy' call
        var tmp_0 = toBoard$lambda;
        var tmp$ret$7 = new sam$kotlin_Comparator$0(tmp_0);
        tmp = sortedWith(tmp0_safe_receiver, tmp$ret$7);
      }
      smalls[i] = tmp;
    }
     while (inductionVariable <= last);
  return new IslandBoard(_this__u8e3s4.t1r_1, _this__u8e3s4.u1r_1, cells, _this__u8e3s4.q1u(), _this__u8e3s4.p1v(), _this__u8e3s4.l1v(), smalls, _this__u8e3s4.v1v());
}
function toCell(_this__u8e3s4, spot) {
  var tmp = toObject(_this__u8e3s4.f1u_1);
  var tmp_0 = _this__u8e3s4.f1u_1.n1v() ? _this__u8e3s4.u1x() : new Long(0, 0);
  var tmp_1 = _this__u8e3s4.h1u_1 > 0;
  var tmp0_elvis_lhs = _this__u8e3s4.v1x();
  return new IslandCell(tmp, _this__u8e3s4.g1u_1, tmp_0, tmp_1, tmp0_elvis_lhs == null ? new Long(0, 0) : tmp0_elvis_lhs, !(_this__u8e3s4.i1u_1 === spot.k1w()), spot.z1x(), spot.y1x(), get_packKey(_this__u8e3s4.f1u_1));
}
function islandPosition(col, row, quarter) {
  return new IslandPosition(col, row, IslandSpot$Companion$getInstance().x1x(quarter % 2 | 0, quarter / 2 | 0));
}
function sam$kotlin_Comparator$0(function_0) {
  this.r21_1 = function_0;
}
protoOf(sam$kotlin_Comparator$0).w9 = function (a, b) {
  return this.r21_1(a, b);
};
protoOf(sam$kotlin_Comparator$0).compare = function (a, b) {
  return this.w9(a, b);
};
protoOf(sam$kotlin_Comparator$0).i2 = function () {
  return this.r21_1;
};
protoOf(sam$kotlin_Comparator$0).equals = function (other) {
  var tmp;
  if (!(other == null) && isInterface(other, Comparator)) {
    var tmp_0;
    if (!(other == null) && isInterface(other, FunctionAdapter)) {
      tmp_0 = equals(this.i2(), other.i2());
    } else {
      tmp_0 = false;
    }
    tmp = tmp_0;
  } else {
    tmp = false;
  }
  return tmp;
};
protoOf(sam$kotlin_Comparator$0).hashCode = function () {
  return hashCode(this.i2());
};
function toBoard$lambda(a, b) {
  // Inline function 'kotlin.comparisons.compareValuesBy' call
  var tmp = a.c13_1 + a.d13_1 | 0;
  var tmp$ret$2 = b.c13_1 + b.d13_1 | 0;
  return compareValues(tmp, tmp$ret$2);
}
function IslandPlay$Host() {
}
function IslandPlay$Placement(tile, at, from, turned) {
  from = from === VOID ? null : from;
  turned = turned === VOID ? false : turned;
  this.f22_1 = tile;
  this.g22_1 = at;
  this.h22_1 = from;
  this.i22_1 = turned;
}
protoOf(IslandPlay$Placement).j22 = function () {
  return this.i22_1 && !this.g22_1.g1s_1.a1u().equals(IslandFootprint$HALF$getInstance());
};
protoOf(IslandPlay$Placement).k22 = function () {
  return this.j22() ? this.f22_1.j1u(VOID, VOID, VOID, !this.f22_1.i1u_1) : this.f22_1;
};
protoOf(IslandPlay$Placement).l22 = function (tile, at, from, turned) {
  return new IslandPlay$Placement(tile, at, from, turned);
};
protoOf(IslandPlay$Placement).m22 = function (tile, at, from, turned, $super) {
  tile = tile === VOID ? this.f22_1 : tile;
  at = at === VOID ? this.g22_1 : at;
  from = from === VOID ? this.h22_1 : from;
  turned = turned === VOID ? this.i22_1 : turned;
  return $super === VOID ? this.l22(tile, at, from, turned) : $super.l22.call(this, tile, at, from, turned);
};
protoOf(IslandPlay$Placement).toString = function () {
  return 'Placement(' + 'tile=' + this.f22_1.toString() + ', ' + 'at=' + this.g22_1.toString() + ', ' + 'from=' + toString(this.h22_1) + ', ' + 'turned=' + this.i22_1 + ')';
};
protoOf(IslandPlay$Placement).hashCode = function () {
  var result = this.f22_1.hashCode();
  result = imul(result, 31) + this.g22_1.hashCode() | 0;
  result = imul(result, 31) + (this.h22_1 == null ? 0 : this.h22_1.hashCode()) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.i22_1) | 0;
  return result;
};
protoOf(IslandPlay$Placement).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IslandPlay$Placement))
    return false;
  if (!this.f22_1.equals(other.f22_1))
    return false;
  if (!this.g22_1.equals(other.g22_1))
    return false;
  if (!equals(this.h22_1, other.h22_1))
    return false;
  if (!(this.i22_1 === other.i22_1))
    return false;
  return true;
};
function IslandPlay$wanted($this) {
  var tmp = $this.q22_1.w1r_1;
  var tmp0_safe_receiver = tmp instanceof IslandTool$Place ? tmp : null;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.m1s_1;
  var tmp_0;
  if (tmp1_safe_receiver == null) {
    tmp_0 = null;
  } else {
    // Inline function 'kotlin.takeIf' call
    var tmp_1;
    if ($this.p22_1 && !tmp1_safe_receiver.o1s().equals(IslandItemKind$CROP$getInstance())) {
      tmp_1 = tmp1_safe_receiver;
    } else {
      tmp_1 = null;
    }
    tmp_0 = tmp_1;
  }
  return tmp_0;
}
function IslandPlay$showPlacement($this) {
  var current = $this.t22_1;
  var wanted = IslandPlay$wanted($this);
  var tmp;
  if (!((current == null ? null : current.h22_1) == null)) {
    // Inline function 'kotlin.takeIf' call
    var tmp_0;
    var tmp_1;
    if ($this.p22_1) {
      var tmp0 = $this.q22_1.x1r_1;
      // Inline function 'kotlin.collections.get' call
      var key = current.h22_1;
      var tmp$ret$2 = (isInterface(tmp0, KtMap) ? tmp0 : THROW_CCE()).u1(key);
      tmp_1 = equals(tmp$ret$2, current.f22_1);
    } else {
      tmp_1 = false;
    }
    if (tmp_1) {
      tmp_0 = current;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  } else {
    if (wanted == null) {
      tmp = null;
    } else {
      var tmp2_safe_receiver = current == null ? null : current.f22_1;
      if (equals(tmp2_safe_receiver == null ? null : tmp2_safe_receiver.f1u_1, wanted)) {
        tmp = current;
      } else {
        tmp = new IslandPlay$Placement(new IslandTile(wanted, new Long(0, 0)), IslandPlay$firstRoomFor($this, wanted));
      }
    }
  }
  $this.t22_1 = tmp;
  IslandPlay$showGhost($this);
}
function IslandPlay$showGhost($this) {
  var placement = $this.t22_1;
  var tmp;
  if (placement == null) {
    tmp = null;
  } else {
    // Inline function 'kotlin.let' call
    tmp = new IslandGhost(toCell(placement.k22(), placement.g22_1.g1s_1), placement.g22_1.e1s_1, placement.g22_1.f1s_1, !$this.q22_1.m1w(placement.g22_1, placement.f22_1.f1u_1, placement.h22_1), placement.f22_1.f1u_1.e1u());
  }
  $this.n22_1.z17(tmp);
  $this.o22_1.c22(!(placement == null));
}
function IslandPlay$firstRoomFor($this, item) {
  var middle = ($this.q22_1.t1r_1 - 1 | 0) / 2.0;
  var spot = IslandSpot$Companion$getInstance().d1u(item.a1u(), IslandSpot$WHOLE$getInstance());
  // Inline function 'kotlin.collections.map' call
  var this_0 = until(0, imul($this.q22_1.t1r_1, $this.q22_1.t1r_1));
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
  var inductionVariable = this_0.y_1;
  var last = this_0.z_1;
  if (inductionVariable <= last)
    do {
      var item_0 = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var it = item_0;
      var tmp$ret$2 = new IslandPosition(it % $this.q22_1.t1r_1 | 0, it / $this.q22_1.t1r_1 | 0, spot);
      destination.h(tmp$ret$2);
    }
     while (!(item_0 === last));
  // Inline function 'kotlin.collections.sortedBy' call
  // Inline function 'kotlin.comparisons.compareBy' call
  var tmp = IslandPlay$IslandPlay$firstRoomFor$lambda(middle);
  var tmp$ret$4 = new IslandPlay$sam$kotlin_Comparator$0(tmp);
  // Inline function 'kotlin.let' call
  var all = sortedWith(destination, tmp$ret$4);
  var tmp$ret$7;
  $l$block: {
    // Inline function 'kotlin.collections.firstOrNull' call
    var _iterator__ex2g4s = all.i();
    while (_iterator__ex2g4s.j()) {
      var element = _iterator__ex2g4s.k();
      if ($this.q22_1.n1w(element, item)) {
        tmp$ret$7 = element;
        break $l$block;
      }
    }
    tmp$ret$7 = null;
  }
  var tmp0_elvis_lhs = tmp$ret$7;
  return tmp0_elvis_lhs == null ? first(all) : tmp0_elvis_lhs;
}
function IslandPlay$onGhostPointed($this, col, row, quarter) {
  var tmp0_elvis_lhs = $this.t22_1;
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return Unit$instance;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var placement = tmp;
  var pointed = islandPosition(col, row, quarter);
  var spot = IslandSpot$Companion$getInstance().l1w(placement.f22_1.f1u_1.a1u(), pointed.g1s_1, placement.g22_1.g1s_1.k1w());
  $this.t22_1 = placement.m22(VOID, pointed.h1s(VOID, VOID, spot));
  IslandPlay$showGhost($this);
}
function IslandPlay$onAction($this, action) {
  var placement = $this.t22_1;
  var target = $this.s22_1;
  switch (action.z1_1) {
    case 3:
      if (placement != null)
        if (!(placement.h22_1 == null)) {
          $this.o22_1.u21(placement.h22_1, placement.g22_1, placement.i22_1);
          $this.t22_1 = null;
          IslandPlay$showGhost($this);
        } else {
          $this.o22_1.t21(placement.g22_1, VOID, placement.j22());
        }

      break;
    case 4:
      $this.t22_1 = null;
      IslandPlay$showGhost($this);
      if ((placement == null ? null : placement.h22_1) == null) {
        $this.o22_1.y21(IslandTool$Hand$instance);
      }

      break;
    case 1:
      if (!(placement == null)) {
        if (placement.f22_1.f1u_1.e1u()) {
          var tmp3_turned = !placement.i22_1;
          var tmp4_at = placement.g22_1.h1s(VOID, VOID, placement.g22_1.g1s_1.h1w());
          $this.t22_1 = placement.m22(VOID, tmp4_at, VOID, tmp3_turned);
          IslandPlay$showGhost($this);
        }
      } else {
        if (target == null)
          null;
        else {
          // Inline function 'kotlin.let' call
          $this.o22_1.w21(target);
        }
      }

      break;
    case 2:
      if (target == null)
        null;
      else {
        // Inline function 'kotlin.let' call
        IslandPlay$unpick($this);
        $this.o22_1.x21(target);
      }

      break;
    case 0:
      if (target == null)
        null;
      else {
        // Inline function 'kotlin.let' call
        var tmp0_elvis_lhs = $this.q22_1.x1r_1.u1(target);
        var tmp;
        if (tmp0_elvis_lhs == null) {
          return Unit$instance;
        } else {
          tmp = tmp0_elvis_lhs;
        }
        var tile = tmp;
        IslandPlay$unpick($this);
        $this.t22_1 = new IslandPlay$Placement(tile, target, target);
        IslandPlay$showGhost($this);
      }

      break;
    default:
      throwNoWhenBranchMatchedException(action);
      break;
  }
}
function IslandPlay$pick($this, position) {
  var tmp0_safe_receiver = $this.q22_1.x1r_1.u1(position);
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.f1u_1;
  var tmp;
  if (tmp1_elvis_lhs == null) {
    return IslandPlay$unpick($this);
  } else {
    tmp = tmp1_elvis_lhs;
  }
  var item = tmp;
  $this.s22_1 = position;
  var tmp_0 = IslandAction$MOVE$getInstance();
  // Inline function 'kotlin.takeIf' call
  var this_0 = IslandAction$TURN$getInstance();
  var tmp_1;
  if (item.e1u()) {
    tmp_1 = this_0;
  } else {
    tmp_1 = null;
  }
  var tmp_2 = tmp_1;
  // Inline function 'kotlin.takeIf' call
  var this_1 = IslandAction$STORE$getInstance();
  var tmp_3;
  if (!item.o1s().equals(IslandItemKind$BUILDING$getInstance())) {
    tmp_3 = this_1;
  } else {
    tmp_3 = null;
  }
  var tmp$ret$2 = tmp_3;
  $this.n22_1.g18(position.e1s_1, position.f1s_1, listOfNotNull([tmp_0, tmp_2, tmp$ret$2]));
}
function IslandPlay$unpick($this) {
  if ($this.s22_1 == null)
    return Unit$instance;
  $this.s22_1 = null;
  if ($this.r22_1 == null) {
    $this.n22_1.i18();
  }
}
function IslandPlay$onTile($this, col, row, quarter) {
  var position = islandPosition(col, row, quarter);
  if (!$this.p22_1) {
    $this.o22_1.t21(position, true);
    return Unit$instance;
  }
  $this.o22_1.a22();
  var tmp0_subject = $this.q22_1.w1r_1;
  if (equals(tmp0_subject, IslandTool$Move$instance)) {
    IslandPlay$carry($this, position);
  } else if (equals(tmp0_subject, IslandTool$Hand$instance)) {
    IslandPlay$pickOrGather($this, position);
  } else {
    $this.o22_1.t21(position);
  }
}
function IslandPlay$pickOrGather($this, position) {
  var at = $this.q22_1.d1w(position);
  var tmp;
  if (at == null) {
    tmp = null;
  } else {
    // Inline function 'kotlin.let' call
    tmp = $this.q22_1.x1r_1.u1(at);
  }
  var tile = tmp;
  var now = $this.o22_1.e22();
  if (at == null || tile == null || equals(at, $this.s22_1)) {
    IslandPlay$unpick($this);
  } else if (tile.e1w(now) || tile.f1w(now)) {
    IslandPlay$unpick($this);
    $this.o22_1.t21(position);
  } else {
    IslandPlay$pick($this, at);
  }
}
function IslandPlay$carry($this, position) {
  var at = $this.q22_1.d1w(position);
  var from = $this.r22_1;
  if (!(at == null) && equals(at, from)) {
    IslandPlay$setDown($this);
  } else if (!(at == null)) {
    $this.r22_1 = at;
    $this.n22_1.h18(at.e1s_1, at.f1s_1);
    $this.o22_1.d22(true);
  } else if (!(from == null)) {
    $this.o22_1.v21(from, position);
    IslandPlay$setDown($this);
  }
}
function IslandPlay$onHouse($this, col, row) {
  if (!$this.p22_1) {
    $this.o22_1.z21();
  } else if (equals($this.q22_1.w1r_1, IslandTool$Move$instance) || equals($this.q22_1.w1r_1, IslandTool$Hand$instance)) {
    IslandPlay$onTile($this, col, row, 0);
  } else {
    $this.o22_1.b22();
  }
}
function IslandPlay$setDown($this) {
  $this.r22_1 = null;
  $this.n22_1.i18();
  $this.o22_1.d22(false);
}
function IslandPlay$sam$kotlin_Comparator$0(function_0) {
  this.u22_1 = function_0;
}
protoOf(IslandPlay$sam$kotlin_Comparator$0).w9 = function (a, b) {
  return this.u22_1(a, b);
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).compare = function (a, b) {
  return this.w9(a, b);
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).i2 = function () {
  return this.u22_1;
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).equals = function (other) {
  var tmp;
  if (!(other == null) && isInterface(other, Comparator)) {
    var tmp_0;
    if (!(other == null) && isInterface(other, FunctionAdapter)) {
      tmp_0 = equals(this.i2(), other.i2());
    } else {
      tmp_0 = false;
    }
    tmp = tmp_0;
  } else {
    tmp = false;
  }
  return tmp;
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).hashCode = function () {
  return hashCode(this.i2());
};
function IslandPlay$IslandPlay$onTile$ref(p0) {
  return constructCallableReference(function (p0_0, p1, p2) {
    var tmp0 = p0;
    IslandPlay$onTile(tmp0, p0_0, p1, p2);
    return Unit$instance;
  }, 3, 0, 12, 'onTile', [p0]);
}
function IslandPlay$IslandPlay$onHouse$ref(p0) {
  return constructCallableReference(function (p0_0, p1) {
    var tmp0 = p0;
    IslandPlay$onHouse(tmp0, p0_0, p1);
    return Unit$instance;
  }, 2, 0, 13, 'onHouse', [p0]);
}
function IslandPlay$IslandPlay$onGhostPointed$ref(p0) {
  return constructCallableReference(function (p0_0, p1, p2) {
    var tmp0 = p0;
    IslandPlay$onGhostPointed(tmp0, p0_0, p1, p2);
    return Unit$instance;
  }, 3, 0, 14, 'onGhostPointed', [p0]);
}
function IslandPlay$IslandPlay$onAction$ref(p0) {
  return constructCallableReference(function (p0_0) {
    var tmp0 = p0;
    IslandPlay$onAction(tmp0, p0_0);
    return Unit$instance;
  }, 1, 0, 15, 'onAction', [p0]);
}
function IslandPlay$IslandPlay$firstRoomFor$lambda($middle) {
  return function (a, b) {
    // Inline function 'kotlin.comparisons.compareValuesBy' call
    // Inline function 'kotlin.math.abs' call
    var x = a.e1s_1 - $middle;
    var tmp = Math.abs(x);
    // Inline function 'kotlin.math.abs' call
    var x_0 = a.f1s_1 - $middle;
    var tmp_0 = tmp + Math.abs(x_0);
    // Inline function 'kotlin.math.abs' call
    var x_1 = b.e1s_1 - $middle;
    var tmp_1 = Math.abs(x_1);
    // Inline function 'kotlin.math.abs' call
    var x_2 = b.f1s_1 - $middle;
    var tmp$ret$4 = tmp_1 + Math.abs(x_2);
    return compareValues(tmp_0, tmp$ret$4);
  };
}
function IslandPlay(scene, host) {
  this.n22_1 = scene;
  this.o22_1 = host;
  this.p22_1 = false;
  this.q22_1 = new IslandState();
  this.r22_1 = null;
  this.s22_1 = null;
  this.t22_1 = null;
  this.n22_1.a10_1 = IslandPlay$IslandPlay$onTile$ref(this);
  this.n22_1.e10_1 = IslandPlay$IslandPlay$onHouse$ref(this);
  this.n22_1.b10_1 = IslandPlay$IslandPlay$onGhostPointed$ref(this);
  this.n22_1.c10_1 = IslandPlay$IslandPlay$onAction$ref(this);
}
protoOf(IslandPlay).v22 = function (state) {
  this.q22_1 = state;
  this.n22_1.e18(toBoard(state));
  var tmp;
  if (!equals(state.w1r_1, IslandTool$Move$instance)) {
    tmp = true;
  } else {
    var tmp0_safe_receiver = this.r22_1;
    var tmp_0;
    if (tmp0_safe_receiver == null) {
      tmp_0 = null;
    } else {
      // Inline function 'kotlin.let' call
      // Inline function 'kotlin.collections.contains' call
      // Inline function 'kotlin.collections.containsKey' call
      var this_0 = state.x1r_1;
      tmp_0 = !(isInterface(this_0, KtMap) ? this_0 : THROW_CCE()).s1(tmp0_safe_receiver);
    }
    tmp = tmp_0 === true;
  }
  if (tmp) {
    IslandPlay$setDown(this);
  }
  var tmp1_safe_receiver = this.s22_1;
  var tmp_1;
  if (tmp1_safe_receiver == null) {
    tmp_1 = null;
  } else {
    // Inline function 'kotlin.let' call
    tmp_1 = state.d1w(tmp1_safe_receiver);
  }
  this.s22_1 = tmp_1;
  if (this.s22_1 == null || !equals(state.w1r_1, IslandTool$Hand$instance)) {
    IslandPlay$unpick(this);
  } else {
    IslandPlay$pick(this, ensureNotNull(this.s22_1));
  }
  IslandPlay$showPlacement(this);
};
protoOf(IslandPlay).w22 = function () {
  this.n22_1.e18(toBoard(this.q22_1));
};
protoOf(IslandPlay).z21 = function () {
  if (this.p22_1)
    return Unit$instance;
  this.p22_1 = true;
  IslandPlay$showPlacement(this);
};
protoOf(IslandPlay).x22 = function () {
  if (!this.p22_1)
    return Unit$instance;
  this.p22_1 = false;
  IslandPlay$setDown(this);
  IslandPlay$unpick(this);
  IslandPlay$showPlacement(this);
};
var IslandShop$Shelf$static_init_state;
function IslandShop$Shelf$static_init() {
  var state = IslandShop$Shelf$static_init_state;
  if (!state)
    return Unit$instance;
  if (state === 2) {
    staticInitializationFailureWithClassName(IslandShop$Shelf);
  }
  IslandShop$Shelf$static_init_state = 0;
  try {
    IslandShop$Shelf$SEEDS$instance = new IslandShop$Shelf('SEEDS', 0);
    IslandShop$Shelf$TREES$instance = new IslandShop$Shelf('TREES', 1);
    IslandShop$Shelf$ANIMALS$instance = new IslandShop$Shelf('ANIMALS', 2);
    IslandShop$Shelf$DECOR$instance = new IslandShop$Shelf('DECOR', 3);
  } catch ($p) {
    var reason = $p;
    IslandShop$Shelf$static_init_state = 2;
    staticInitializationFailure(reason);
  }
}
var IslandShop$Shelf$SEEDS$instance;
var IslandShop$Shelf$TREES$instance;
var IslandShop$Shelf$ANIMALS$instance;
var IslandShop$Shelf$DECOR$instance;
function IslandShop$Shelf$SEEDS$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$SEEDS$instance;
}
function IslandShop$Shelf$TREES$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$TREES$instance;
}
function IslandShop$Shelf$ANIMALS$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$ANIMALS$instance;
}
function IslandShop$Shelf$DECOR$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$DECOR$instance;
}
var IslandShop$instance;
function IslandShop$getInstance() {
  if (IslandShop$instance == null)
    new IslandShop();
  return IslandShop$instance;
}
function IslandShop$Shelf(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function IslandShop$IslandShop$_get_goods_$lambda_n25ykw(it) {
  return it.q1u();
}
function IslandShop$IslandShop$_get_goods_$lambda_n25ykw_0(it) {
  return it.l1u();
}
function IslandShop() {
  IslandShop$instance = this;
  this.y22_1 = setOf([IslandItem$Companion$getInstance().g1t_1, IslandItem$Companion$getInstance().o1t_1]);
}
protoOf(IslandShop).z22 = function () {
  var tmp = plus_0(IslandItem$Companion$getInstance().x1(), IslandPackItems$getInstance().b1y());
  var tmp_0 = IslandShop$IslandShop$_get_goods_$lambda_n25ykw;
  return sortedWith(tmp, compareBy([tmp_0, IslandShop$IslandShop$_get_goods_$lambda_n25ykw_0]));
};
protoOf(IslandShop).a23 = function (item) {
  return item.o1s().equals(IslandItemKind$CROP$getInstance()) ? IslandShop$Shelf$SEEDS$getInstance() : item.o1s().equals(IslandItemKind$TREE$getInstance()) || this.y22_1.s(item) ? IslandShop$Shelf$TREES$getInstance() : item.o1s().equals(IslandItemKind$ANIMAL$getInstance()) ? IslandShop$Shelf$ANIMALS$getInstance() : item.o1s().equals(IslandItemKind$DECORATION$getInstance()) ? IslandShop$Shelf$DECOR$getInstance() : null;
};
var LookChoice$Companion$instance;
function LookChoice$Own(look) {
  this.b23_1 = look;
}
protoOf(LookChoice$Own).q1 = function () {
  // Inline function 'kotlin.text.lowercase' call
  // Inline function 'kotlin.js.asDynamic' call
  return this.b23_1.y1_1.toLowerCase();
};
protoOf(LookChoice$Own).c23 = function () {
  return new IslandDress(this.q1(), this.b23_1.equals(IslandLook$SNOW$getInstance()) ? IslandGround$SNOW$getInstance() : IslandGround$MEADOW$getInstance());
};
protoOf(LookChoice$Own).toString = function () {
  return 'Own(' + 'look=' + this.b23_1.toString() + ')';
};
protoOf(LookChoice$Own).hashCode = function () {
  return this.b23_1.hashCode();
};
protoOf(LookChoice$Own).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof LookChoice$Own))
    return false;
  if (!this.b23_1.equals(other.b23_1))
    return false;
  return true;
};
function LookChoice$FromPack(key, packageName, name, packName, base, colours, wallpaper) {
  this.d23_1 = key;
  this.e23_1 = packageName;
  this.f23_1 = name;
  this.g23_1 = packName;
  this.h23_1 = base;
  this.i23_1 = colours;
  this.j23_1 = wallpaper;
}
protoOf(LookChoice$FromPack).c23 = function () {
  return new IslandDress(this.d23_1, this.h23_1.equals(PackLookBase$SNOW$getInstance()) ? IslandGround$SNOW$getInstance() : IslandGround$MEADOW$getInstance(), this.i23_1);
};
protoOf(LookChoice$FromPack).toString = function () {
  return 'FromPack(' + 'key=' + this.d23_1 + ', ' + 'packageName=' + this.e23_1 + ', ' + 'name=' + this.f23_1 + ', ' + 'packName=' + this.g23_1 + ', ' + 'base=' + this.h23_1.toString() + ', ' + 'colours=' + toString_0(this.i23_1) + ', ' + 'wallpaper=' + this.j23_1 + ')';
};
protoOf(LookChoice$FromPack).hashCode = function () {
  var result = getStringHashCode(this.d23_1);
  result = imul(result, 31) + getStringHashCode(this.e23_1) | 0;
  result = imul(result, 31) + getStringHashCode(this.f23_1) | 0;
  result = imul(result, 31) + getStringHashCode(this.g23_1) | 0;
  result = imul(result, 31) + this.h23_1.hashCode() | 0;
  result = imul(result, 31) + hashCode(this.i23_1) | 0;
  result = imul(result, 31) + (this.j23_1 == null ? 0 : getStringHashCode(this.j23_1)) | 0;
  return result;
};
protoOf(LookChoice$FromPack).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof LookChoice$FromPack))
    return false;
  if (!(this.d23_1 === other.d23_1))
    return false;
  if (!(this.e23_1 === other.e23_1))
    return false;
  if (!(this.f23_1 === other.f23_1))
    return false;
  if (!(this.g23_1 === other.g23_1))
    return false;
  if (!this.h23_1.equals(other.h23_1))
    return false;
  if (!equals(this.i23_1, other.i23_1))
    return false;
  if (!(this.j23_1 == other.j23_1))
    return false;
  return true;
};
function LookChoice$Companion() {
}
protoOf(LookChoice$Companion).k23 = function (packs, language) {
  // Inline function 'kotlin.collections.flatMap' call
  var tmp0 = packs.i1o_1;
  // Inline function 'kotlin.collections.flatMapTo' call
  var destination = ArrayList$ArrayList_init_$Create$_0();
  var _iterator__ex2g4s = tmp0.i();
  while (_iterator__ex2g4s.j()) {
    var element = _iterator__ex2g4s.k();
    var tmp$ret$2;
    $l$block: {
      var tmp0_elvis_lhs = element.d1o_1;
      var tmp;
      if (tmp0_elvis_lhs == null) {
        tmp$ret$2 = emptyList();
        break $l$block;
      } else {
        tmp = tmp0_elvis_lhs;
      }
      var pack = tmp;
      // Inline function 'kotlin.collections.map' call
      var this_0 = pack.x1n_1;
      // Inline function 'kotlin.collections.mapTo' call
      var destination_0 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
      var _iterator__ex2g4s_0 = this_0.i();
      while (_iterator__ex2g4s_0.j()) {
        var item = _iterator__ex2g4s_0.k();
        var tmp$ret$5 = new LookChoice$FromPack(element.g1o(item.k1p_1), element.c1o_1, inLanguage(item.l1p_1, language), pack.q1n_1, item.m1p_1, item.n1p_1, item.o1p_1);
        destination_0.h(tmp$ret$5);
      }
      tmp$ret$2 = destination_0;
    }
    var list = tmp$ret$2;
    addAll(destination, list);
  }
  return destination;
};
function get_BUILT_IN_LOOKS() {
  _init_properties_PackArtMapper_kt__czomex();
  return BUILT_IN_LOOKS;
}
var BUILT_IN_LOOKS;
function toPackArt(_this__u8e3s4) {
  _init_properties_PackArtMapper_kt__czomex();
  var tmp0_elvis_lhs = _this__u8e3s4.d1o_1;
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return null;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var pack = tmp;
  // Inline function 'kotlin.collections.map' call
  var this_0 = pack.v1n_1;
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.i();
  while (_iterator__ex2g4s.j()) {
    var item = _iterator__ex2g4s.k();
    var tmp$ret$2 = new PackColour(item.p1p_1, item.q1p_1);
    destination.h(tmp$ret$2);
  }
  // Inline function 'kotlin.collections.map' call
  var this_1 = pack.w1n_1;
  // Inline function 'kotlin.collections.mapTo' call
  var destination_0 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_1, 10));
  var _iterator__ex2g4s_0 = this_1.i();
  while (_iterator__ex2g4s_0.j()) {
    var item_0 = _iterator__ex2g4s_0.k();
    var tmp_0 = qualified(_this__u8e3s4, item_0.v1p_1);
    var tmp0_safe_receiver = item_0.w1p_1;
    var tmp_1;
    if (tmp0_safe_receiver == null) {
      tmp_1 = null;
    } else {
      // Inline function 'kotlin.let' call
      tmp_1 = sceneLookName(_this__u8e3s4.c1o_1, tmp0_safe_receiver);
    }
    var tmp$ret$5 = new PackDrawing(tmp_0, tmp_1, item_0.x1p_1, item_0.y1p_1, item_0.z1p_1);
    destination_0.h(tmp$ret$5);
  }
  return new PackArt(pack.p1n_1, destination, destination_0);
}
function qualified(_this__u8e3s4, slot) {
  _init_properties_PackArtMapper_kt__czomex();
  return startsWith(slot, 'item:') ? 'item:' + _this__u8e3s4.c1o_1 + '/' + removePrefix(slot, 'item:') : slot;
}
function sceneLookName(packageName, look) {
  _init_properties_PackArtMapper_kt__czomex();
  return get_BUILT_IN_LOOKS().s(look) ? look : packageName + '/' + look;
}
var properties_initialized_PackArtMapper_kt_kswdqd;
function _init_properties_PackArtMapper_kt__czomex() {
  var state = properties_initialized_PackArtMapper_kt_kswdqd;
  if (!state)
    return Unit$instance;
  if (state === 2)
    staticInitializationFailureWithClassName();
  properties_initialized_PackArtMapper_kt_kswdqd = 0;
  try {
    BUILT_IN_LOOKS = setOf(['meadow', 'snow']);
  } catch ($p) {
    var reason = $p;
    properties_initialized_PackArtMapper_kt_kswdqd = 2;
    staticInitializationFailure(reason);
  }
}
function recipe(_this__u8e3s4, picture, $completion) {
  return (new $recipeCOROUTINE$(_this__u8e3s4, picture, $completion)).k7();
}
function toPov(_this__u8e3s4) {
  return new PovSpot(_this__u8e3s4.p1q_1, _this__u8e3s4.q1q_1);
}
function $recipeCOROUTINE$(_this__u8e3s4, picture, resultContinuation) {
  CoroutineImpl.call(this, resultContinuation);
  this.t23_1 = _this__u8e3s4;
  this.u23_1 = picture;
}
protoOf($recipeCOROUTINE$).k7 = function () {
  var suspendResult = this.e7_1;
  $sm: do
    try {
      var tmp = this.c7_1;
      switch (tmp) {
        case 0:
          this.d7_1 = 3;
          this.w23_1 = substringBeforeLast(this.t23_1.k21_1, Char$__init__impl__fq95zl(47));
          this.c7_1 = 1;
          suspendResult = this.u23_1(this.w23_1, this.t23_1.l21_1.w1o_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 1:
          var tmp0_safe_receiver = suspendResult;
          var tmp_0;
          if (tmp0_safe_receiver == null) {
            tmp_0 = null;
          } else {
            var tmp_1;
            if (PovRecipe$Companion$getInstance().p1g(tmp0_safe_receiver)) {
              tmp_1 = tmp0_safe_receiver;
            } else {
              tmp_1 = null;
            }
            tmp_0 = tmp_1;
          }

          var tmp1_elvis_lhs = tmp_0;
          var tmp_2;
          if (tmp1_elvis_lhs == null) {
            return null;
          } else {
            tmp_2 = tmp1_elvis_lhs;
          }

          this.v23_1 = tmp_2;
          this.c7_1 = 2;
          suspendResult = this.u23_1(this.w23_1, this.t23_1.l21_1.x1o_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 2:
          var tmp2_safe_receiver = suspendResult;
          var tmp_3;
          if (tmp2_safe_receiver == null) {
            tmp_3 = null;
          } else {
            var tmp_4;
            if (PovRecipe$Companion$getInstance().p1g(tmp2_safe_receiver)) {
              tmp_4 = tmp2_safe_receiver;
            } else {
              tmp_4 = null;
            }
            tmp_3 = tmp_4;
          }

          var tmp3_elvis_lhs = tmp_3;
          var tmp_5;
          if (tmp3_elvis_lhs == null) {
            return null;
          } else {
            tmp_5 = tmp3_elvis_lhs;
          }

          var map = tmp_5;
          var tmp4_safe_receiver = this.t23_1.l21_1.a1p_1;
          var tmp_6;
          if (tmp4_safe_receiver == null) {
            tmp_6 = null;
          } else {
            var tmp_7 = toPov(tmp4_safe_receiver.n1q_1);
            var tmp_8 = toPov(tmp4_safe_receiver.o1q_1);
            var tmp0_subject = tmp4_safe_receiver.m1q_1;
            switch (tmp0_subject.z1_1) {
              case 0:
                var tmp_9 = PovMoonStyle$VIOLET$getInstance();
                break;
              case 1:
                tmp_9 = PovMoonStyle$SILVER$getInstance();
                break;
              case 2:
                tmp_9 = PovMoonStyle$AMBER$getInstance();
                break;
              default:
                throwNoWhenBranchMatchedException(tmp0_subject);
                break;
            }
            tmp_6 = new PovMoon(tmp_7, tmp_8, tmp_9);
          }

          var tmp_10 = tmp_6;
          var tmp5_safe_receiver = this.t23_1.l21_1.b1p_1;
          return new PovRecipe(this.t23_1.k21_1, this.v23_1, map, tmp_10, this.t23_1.l21_1.z1o_1, tmp5_safe_receiver == null ? null : toPov(tmp5_safe_receiver), this.t23_1.l21_1.c1p_1.r1q_1, this.t23_1.l21_1.c1p_1.s1q_1, this.t23_1.l21_1.d1p_1);
        case 3:
          throw this.f7_1;
      }
    } catch ($p) {
      var e = $p;
      if (this.d7_1 === 3) {
        throw e;
      } else {
        this.c7_1 = this.d7_1;
        this.f7_1 = e;
      }
    }
   while (true);
};
function islandRedraws(_this__u8e3s4) {
  var tmp = IslandPackArt$getInstance();
  // Inline function 'kotlin.collections.mapNotNull' call
  // Inline function 'kotlin.collections.mapNotNullTo' call
  var destination = ArrayList$ArrayList_init_$Create$_0();
  // Inline function 'kotlin.collections.forEach' call
  var _iterator__ex2g4s = _this__u8e3s4.i();
  while (_iterator__ex2g4s.j()) {
    var element = _iterator__ex2g4s.k();
    var tmp0_safe_receiver = toPackArt(element);
    if (tmp0_safe_receiver == null)
      null;
    else {
      // Inline function 'kotlin.let' call
      destination.h(tmp0_safe_receiver);
    }
  }
  return tmp.zx(destination);
}
function sceneRecipe(_this__u8e3s4, key, picture, $completion) {
  return (new $sceneRecipeCOROUTINE$(_this__u8e3s4, key, picture, $completion)).k7();
}
function $sceneRecipeCOROUTINE$(_this__u8e3s4, key, picture, resultContinuation) {
  CoroutineImpl.call(this, resultContinuation);
  this.f24_1 = _this__u8e3s4;
  this.g24_1 = key;
  this.h24_1 = picture;
}
protoOf($sceneRecipeCOROUTINE$).k7 = function () {
  var suspendResult = this.e7_1;
  $sm: do
    try {
      var tmp = this.c7_1;
      switch (tmp) {
        case 0:
          this.d7_1 = 2;
          var tmp0_elvis_lhs = this.f24_1.e1p(this.g24_1);
          var tmp_0;
          if (tmp0_elvis_lhs == null) {
            return null;
          } else {
            tmp_0 = tmp0_elvis_lhs;
          }

          var _destruct__k2r9zo = tmp_0;
          var installed = _destruct__k2r9zo.ma();
          this.i24_1 = _destruct__k2r9zo.na();
          var tmp1_elvis_lhs = installed.d1o_1;
          var tmp_1;
          if (tmp1_elvis_lhs == null) {
            return null;
          } else {
            tmp_1 = tmp1_elvis_lhs;
          }

          this.j24_1 = tmp_1;
          this.c7_1 = 1;
          suspendResult = this.h24_1(installed.c1o_1, this.i24_1.m1o_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 1:
          var tmp2_elvis_lhs = suspendResult;
          var tmp_2;
          if (tmp2_elvis_lhs == null) {
            return null;
          } else {
            tmp_2 = tmp2_elvis_lhs;
          }

          var backdrop = tmp_2;
          var tmp_3;
          var containsArg = backdrop.cg_1;
          if (!(160 <= containsArg ? containsArg <= 320 : false)) {
            tmp_3 = true;
          } else {
            var containsArg_0 = backdrop.dg_1;
            tmp_3 = !(100 <= containsArg_0 ? containsArg_0 <= 400 : false);
          }

          if (tmp_3)
            return null;
          var this_0 = this.j24_1.v1n_1;
          var destination = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
          var _iterator__ex2g4s = this_0.i();
          while (_iterator__ex2g4s.j()) {
            var item = _iterator__ex2g4s.k();
            destination.h(new PackColour(item.p1p_1, item.q1p_1));
          }

          var colours = destination;
          var tmp0 = this.i24_1.s1o_1;
          var destination_0 = ArrayList$ArrayList_init_$Create$_0();
          var _iterator__ex2g4s_0 = tmp0.i();
          while (_iterator__ex2g4s_0.j()) {
            var element = _iterator__ex2g4s_0.k();
            var tmp$ret$2 = Unit$instance;
            l$ret$3: do {
              var tmp0_0 = this.j24_1.w1n_1;
              var tmp$ret$0;
              l$ret$1: do {
                var _iterator__ex2g4s_1 = tmp0_0.i();
                while (_iterator__ex2g4s_1.j()) {
                  var element_0 = _iterator__ex2g4s_1.k();
                  if (element_0.v1p_1 === 'scene:' + this.i24_1.k1o_1 + ':' + element.r1p_1) {
                    tmp$ret$0 = element_0;
                    break l$ret$1;
                  }
                }
                tmp$ret$0 = null;
              }
               while (false);
              var tmp0_elvis_lhs_0 = tmp$ret$0;
              var tmp_4;
              if (tmp0_elvis_lhs_0 == null) {
                tmp$ret$2 = null;
                break l$ret$3;
              } else {
                tmp_4 = tmp0_elvis_lhs_0;
              }
              var sprite = tmp_4;
              var this_1 = sprite.z1p_1;
              var destination_1 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_1, 10));
              var _iterator__ex2g4s_2 = this_1.i();
              while (_iterator__ex2g4s_2.j()) {
                var item_0 = _iterator__ex2g4s_2.k();
                destination_1.h(packPixelsToArgb(item_0, colours));
              }
              var tmp1_subject = element.u1p_1;
              switch (tmp1_subject.z1_1) {
                case 0:
                  var tmp_5 = ActorCue$ALWAYS$getInstance();
                  break;
                case 1:
                  tmp_5 = ActorCue$DAY$getInstance();
                  break;
                case 2:
                  tmp_5 = ActorCue$NIGHT$getInstance();
                  break;
                case 3:
                  tmp_5 = ActorCue$RAIN$getInstance();
                  break;
                case 4:
                  tmp_5 = ActorCue$MUSIC$getInstance();
                  break;
                case 5:
                  tmp_5 = ActorCue$CHARGING$getInstance();
                  break;
                case 6:
                  tmp_5 = ActorCue$LOW_BATTERY$getInstance();
                  break;
                default:
                  throwNoWhenBranchMatchedException(tmp1_subject);
                  break;
              }
              tmp$ret$2 = new SceneActor(sprite.x1p_1, sprite.y1p_1, destination_1, element.s1p_1, element.t1p_1, tmp_5);
            }
             while (false);
            var tmp0_safe_receiver = tmp$ret$2;
            if (tmp0_safe_receiver == null)
              null;
            else {
              destination_0.h(tmp0_safe_receiver);
            }
          }

          var actors = destination_0;
          var tmp3_elvis_lhs = this.i24_1.o1o_1;
          var artHeight = tmp3_elvis_lhs == null ? backdrop.dg_1 - this.i24_1.n1o_1 | 0 : tmp3_elvis_lhs;
          var tmp_6 = coerceIn(this.i24_1.n1o_1, 0, backdrop.dg_1 - 1 | 0);
          var tmp_7 = coerceIn(artHeight, 1, backdrop.dg_1 - coerceIn(this.i24_1.n1o_1, 0, backdrop.dg_1 - 1 | 0) | 0);
          var tmp_8 = toSet(this.i24_1.p1o_1);
          var tmp4_safe_receiver = this.i24_1.q1o_1;
          var tmp5_safe_receiver = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.b1q_1;
          var tmp0_elvis_lhs_1 = tmp5_safe_receiver == null ? null : toSet(tmp5_safe_receiver);
          var tmp_9 = tmp0_elvis_lhs_1 == null ? emptySet() : tmp0_elvis_lhs_1;
          var tmp6_safe_receiver = this.i24_1.q1o_1;
          var tmp_10;
          if (tmp6_safe_receiver == null) {
            tmp_10 = null;
          } else {
            tmp_10 = new Int32Array([tmp6_safe_receiver.c1q_1, tmp6_safe_receiver.d1q_1, tmp6_safe_receiver.e1q_1, tmp6_safe_receiver.f1q_1]);
          }

          var tmp_11 = tmp_10;
          var this_2 = this.i24_1.r1o_1;
          var destination_2 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_2, 10));
          var _iterator__ex2g4s_3 = this_2.i();
          while (_iterator__ex2g4s_3.j()) {
            var item_1 = _iterator__ex2g4s_3.k();
            destination_2.h(new SceneLamp(item_1.g1q_1, item_1.h1q_1, item_1.i1q_1, item_1.j1q_1, item_1.k1q_1, item_1.l1q_1));
          }

          return new SceneRecipe(backdrop.cg_1, backdrop.dg_1, backdrop.eg_1, tmp_6, tmp_7, tmp_8, tmp_9, tmp_11, destination_2, actors, this.i24_1.t1o_1);
        case 2:
          throw this.f7_1;
      }
    } catch ($p) {
      var e = $p;
      if (this.d7_1 === 2) {
        throw e;
      } else {
        this.c7_1 = this.d7_1;
        this.f7_1 = e;
      }
    }
   while (true);
};
var SceneFraming$instance;
function SceneFraming() {
  this.k24_1 = 360;
  this.l24_1 = 290;
  this.m24_1 = 150;
  this.n24_1 = 360;
  this.o24_1 = 190;
  this.p24_1 = 96;
}
protoOf(SceneFraming).q24 = function (width, full) {
  return full ? imul(width, 150) / 216 | 0 : width;
};
function sceneMoment(weather, dayOfWeek, hour) {
  switch (weather.z1_1) {
    case 0:
      var tmp = SceneWeather$CLEAR$getInstance();
      break;
    case 1:
      tmp = SceneWeather$CLOUDY$getInstance();
      break;
    case 2:
      tmp = SceneWeather$RAIN$getInstance();
      break;
    case 3:
      tmp = SceneWeather$SNOW$getInstance();
      break;
    default:
      throwNoWhenBranchMatchedException(weather);
      break;
  }
  var sky = tmp;
  var tmp1_subject = DayLife$instance.s1r(dayOfWeek, hour);
  switch (tmp1_subject.z1_1) {
    case 0:
      var tmp_0 = DayRoutine$SLEEP$getInstance();
      break;
    case 1:
      tmp_0 = DayRoutine$COFFEE$getInstance();
      break;
    case 2:
      tmp_0 = DayRoutine$WORK$getInstance();
      break;
    case 3:
      tmp_0 = DayRoutine$WANDER$getInstance();
      break;
    case 4:
      tmp_0 = DayRoutine$WINE$getInstance();
      break;
    default:
      throwNoWhenBranchMatchedException(tmp1_subject);
      break;
  }
  var routine = tmp_0;
  return new SceneMoment(sky, routine);
}
//region block: init
IslandShop$Shelf$static_init_state = 1;
LookChoice$Companion$instance = new LookChoice$Companion();
properties_initialized_PackArtMapper_kt_kswdqd = 1;
SceneFraming$instance = new SceneFraming();
//endregion
//region block: exports
export {
  IslandPlay$Host as IslandPlay$Hostupp73ox29hgy,
  IslandPlay as IslandPlay12niv1ovfcu3r,
  LookChoice$Own as LookChoice$Own3fficmu2fqe11,
  islandRedraws as islandRedrawsuwa3b50j9mcn,
  get_packKey as get_packKey19a9jou8t37zl,
  sceneMoment as sceneMoment1ncha0yc0062s,
  toObject as toObject1flpqnx282sgg,
  IslandShop$getInstance as IslandShop$getInstance2cg0u8sukzzo8,
  LookChoice$Companion$instance as LookChoice$Companion$instance10n2m815arxl3,
  SceneFraming$instance as SceneFraming$instance1qfdl06cwgn62,
  recipe as recipe1zym5hq3uxdnc,
  sceneRecipe as sceneRecipe2im6tcjaycamy,
  move$default as move$default3gbap6k9zz23x,
  tap$default as tap$default2bamkjjavyp9q,
};
//endregion

//# sourceMappingURL=luma-launcher-feature-livingscene.mjs.map
